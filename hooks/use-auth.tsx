"use client"

import { useState, useEffect, useContext, createContext, useCallback, type ReactNode } from "react"
import type { User, Session } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"

// ユーザーロールの型定義
export type UserRole = "admin" | "user" | "guest"

// 認証状態の型定義
interface AuthState {
  user: User | null
  session: Session | null
  userRole: UserRole
  loading: boolean
  initialized: boolean
  error: string | null
}

// 認証コンテキストの型定義
interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logOut: () => Promise<void>
  loginWithGoogle: () => Promise<void>
  resetError: () => void
}

// デフォルト値を持つ認証コンテキストを作成
const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  userRole: "guest",
  loading: true,
  initialized: false,
  error: null,
  login: async () => {},
  register: async () => {},
  logOut: async () => {},
  loginWithGoogle: async () => {},
  resetError: () => {},
})

// 認証プロバイダーコンポーネント
export function AuthProvider({ children }: { children: ReactNode }) {
  // 認証状態
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    userRole: "guest",
    loading: true,
    initialized: false,
    error: null,
  })

  // 認証状態を更新する関数
  const updateAuthState = useCallback((newState: Partial<AuthState>) => {
    setAuthState((prevState) => ({ ...prevState, ...newState }))
  }, [])

  // エラーをリセットする関数
  const resetError = useCallback(() => {
    updateAuthState({ error: null })
  }, [updateAuthState])

  // ユーザーロールをSupabaseから取得する関数
  const fetchUserRole = useCallback(
    async (userId: string): Promise<UserRole> => {
      try {
        const { data, error } = await supabase.from("users").select("role").eq("id", userId).single()

        if (error) {
          // ユーザーが存在しない場合は新規作成
          if (error.code === "PGRST116") {
            const { error: insertError } = await supabase.from("users").insert([
              {
                id: userId,
                role: "user",
                email: authState.user?.email || "",
                created_at: new Date().toISOString(),
              },
            ])

            if (insertError) {
              console.error("Auth: 新規ユーザー情報の保存に失敗しました:", insertError)
            }
            return "user"
          }
          throw error
        }

        return (data?.role as UserRole) || "user"
      } catch (err) {
        console.error("Auth: ユーザーロールの取得エラー:", err)
        return "user"
      }
    },
    [authState.user],
  )

  // 認証状態の変更を処理する関数
  const handleAuthStateChange = useCallback(
    async (session: Session | null) => {
      if (process.env.NODE_ENV === 'development') {
        console.log("Auth: 認証状態変更を処理:", session ? `ユーザーID: ${session.user.id}` : "未ログイン")
      }

      try {
        if (session?.user) {
          // ユーザーがログインしている場合
          const userRole = await fetchUserRole(session.user.id)
          updateAuthState({
            user: session.user,
            session,
            userRole,
            loading: false,
            initialized: true,
          })
        } else {
          // ユーザーがログインしていない場合
          updateAuthState({
            user: null,
            session: null,
            userRole: "guest",
            loading: false,
            initialized: true,
          })
        }
      } catch (err) {
        console.error("Auth: 認証状態処理エラー:", err)
        updateAuthState({
          loading: false,
          initialized: true,
          error: "認証状態の処理中にエラーが発生しました",
        })
      }
    },
    [fetchUserRole, updateAuthState],
  )

  // Supabase認証状態監視
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log("Auth: Supabase認証状態監視を設定")
    }

    // 現在のセッションを取得
    const getInitialSession = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()
        if (error) {
          console.error("Auth: 初期セッション取得エラー:", error)
          updateAuthState({
            loading: false,
            initialized: true,
            error: "セッションの取得に失敗しました",
          })
          return
        }

        await handleAuthStateChange(session)
      } catch (err) {
        console.error("Auth: 初期セッション処理エラー:", err)
        updateAuthState({
          loading: false,
          initialized: true,
          error: "認証の初期化に失敗しました",
        })
      }
    }

    // 認証状態の変更を監視
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (process.env.NODE_ENV === 'development') {
        console.log("Auth: 認証イベント:", event, session ? `ユーザーID: ${session.user.id}` : "未ログイン")
      }
      await handleAuthStateChange(session)
    })

    // 初期セッションを取得
    getInitialSession()

    // クリーンアップ関数
    return () => {
      subscription.unsubscribe()
    }
  }, [handleAuthStateChange, updateAuthState])

  // メール/パスワードによるログイン
  const login = useCallback(
    async (email: string, password: string) => {
      updateAuthState({ loading: true, error: null })

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) {
          throw error
        }

        // 認証状態は onAuthStateChange で自動的に更新される
        if (process.env.NODE_ENV === 'development') {
          console.log("Auth: ログイン成功")
        }
      } catch (err: any) {
        console.error("Auth: ログインエラー:", err)

        // エラーメッセージを日本語化
        let errorMessage = "ログイン中にエラーが発生しました"
        if (err.message?.includes("Invalid login credentials")) {
          errorMessage = "メールアドレスまたはパスワードが正しくありません"
        } else if (err.message?.includes("Email not confirmed")) {
          errorMessage = "メールアドレスが確認されていません。確認メールをチェックしてください"
        } else if (err.message?.includes("Too many requests")) {
          errorMessage = "ログイン試行回数が多すぎます。しばらく時間をおいてから再試行してください"
        } else if (err.message?.includes("Network error")) {
          errorMessage = "ネットワークエラーが発生しました。インターネット接続を確認してください"
        }

        updateAuthState({ loading: false, error: errorMessage })
        throw err
      }
    },
    [updateAuthState],
  )

  // ユーザー新規登録
  const register = useCallback(
    async (email: string, password: string) => {
      updateAuthState({ loading: true, error: null })

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        })

        if (error) {
          throw error
        }

        // 認証状態は onAuthStateChange で自動的に更新される
        if (process.env.NODE_ENV === 'development') {
          console.log("Auth: 登録成功")
        }
      } catch (err: any) {
        console.error("Auth: 登録エラー:", err)

        // エラーメッセージを日本語化
        let errorMessage = "アカウント登録中にエラーが発生しました"
        if (err.message?.includes("User already registered")) {
          errorMessage = "このメールアドレスは既に使用されています"
        } else if (err.message?.includes("Password should be")) {
          errorMessage = "パスワードが弱すぎます。より強力なパスワードを設定してください"
        } else if (err.message?.includes("Invalid email")) {
          errorMessage = "メールアドレスの形式が正しくありません"
        } else if (err.message?.includes("Network error")) {
          errorMessage = "ネットワークエラーが発生しました。インターネット接続を確認してください"
        }

        updateAuthState({ loading: false, error: errorMessage })
        throw err
      }
    },
    [updateAuthState],
  )

  // ログアウト処理
  const logOut = useCallback(async () => {
    updateAuthState({ loading: true, error: null })

    try {
      const { error } = await supabase.auth.signOut()

      if (error) {
        throw error
      }

      // 認証状態は onAuthStateChange で自動的に更新される
      if (process.env.NODE_ENV === 'development') {
        console.log("Auth: ログアウト成功")
      }
    } catch (err: any) {
      console.error("Auth: ログアウトエラー:", err)
      updateAuthState({
        loading: false,
        error: err.message || "ログアウト中にエラーが発生しました",
      })
    }
  }, [updateAuthState])

  // Google認証によるログイン
  const loginWithGoogle = useCallback(async () => {
    updateAuthState({ loading: true, error: null })

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      })

      if (error) {
        throw error
      }

      // OAuth認証の場合、リダイレクトが発生するため、ここでは状態更新しない
      if (process.env.NODE_ENV === 'development') {
        console.log("Auth: Google認証開始")
      }
    } catch (err: any) {
      console.error("Auth: Google認証エラー:", err)

      // エラーメッセージを日本語化
      let errorMessage = "Google認証中にエラーが発生しました"
      if (err.message?.includes("popup")) {
        errorMessage = "認証ポップアップに関する問題が発生しました。再度お試しください"
      } else if (err.message?.includes("Network error")) {
        errorMessage = "ネットワークエラーが発生しました。インターネット接続を確認してください"
      }

      updateAuthState({ loading: false, error: errorMessage })
      throw err
    }
  }, [updateAuthState])

  // コンテキストの値
  const value = {
    ...authState,
    login,
    register,
    logOut,
    loginWithGoogle,
    resetError,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// 認証情報を使用するためのカスタムフック
export const useAuth = () => useContext(AuthContext)
