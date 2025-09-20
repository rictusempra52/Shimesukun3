"use client"

import type React from "react"
import { useState, useEffect, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/hooks/use-auth"

export default function LoginPage() {
  // フォーム状態
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [formErrors, setFormErrors] = useState<{ email?: string; password?: string }>({})

  // 認証状態
  const { user, session, login, loginWithGoogle, error, initialized, resetError } = useAuth()

  // ナビゲーション
  const router = useRouter()

  // デバッグ情報

  // リダイレクト制御
  const redirectExecuted = useRef(false)
  const [redirecting, setRedirecting] = useState(false)

  // デバッグ情報を更新（開発環境のみ）
  const debugInfo = useMemo(() => {
    if (process.env.NODE_ENV !== 'development') return ''
    
    return JSON.stringify(
      {
        user: user ? { id: user.id, email: user.email } : null,
        session: session
          ? {
              access_token: session.access_token ? "存在" : "なし",
              expires_at: session.expires_at,
            }
          : null,
        initialized,
        error,
        redirectExecuted: redirectExecuted.current,
        redirecting,
        timestamp: new Date().toISOString(),
      },
      null,
      2,
    )
  }, [user, session, initialized, error, redirecting])

  // 認証済みユーザーのリダイレクト処理（改善版）
  useEffect(() => {
    // 初期化が完了していない場合は何もしない
    if (!initialized) {
      if (process.env.NODE_ENV === 'development') {
        console.log("ログインページ: 初期化待機中")
      }
      return
    }

    // 既にリダイレクトが実行済みの場合は何もしない
    if (redirectExecuted.current || redirecting) {
      if (process.env.NODE_ENV === 'development') {
        console.log("ログインページ: リダイレクト処理済み")
      }
      return
    }

    // ユーザーがログイン済みかつセッションが有効な場合
    if (user && session) {
      if (process.env.NODE_ENV === 'development') {
        console.log("ログインページ: 認証済みユーザーをダッシュボードにリダイレクト")
      }
      redirectExecuted.current = true
      setRedirecting(true)

      // 少し遅延させてリダイレクト（状態更新の競合を防ぐ）
      setTimeout(() => {
        router.push("/dashboard")
      }, 100)
    }
  }, [user, session, initialized, router, redirecting])

  // フォームバリデーション
  const validateForm = (): boolean => {
    const errors: { email?: string; password?: string } = {}

    // メールアドレスの検証
    if (!email) {
      errors.email = "メールアドレスを入力してください"
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "有効なメールアドレスを入力してください"
    }

    // パスワードの検証
    if (!password) {
      errors.password = "パスワードを入力してください"
    } else if (password.length < 6) {
      errors.password = "パスワードは6文字以上で入力してください"
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // フォーム送信処理
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // バリデーション
    if (!validateForm()) {
      return
    }

    // エラーをクリア
    resetError()
    setIsLoggingIn(true)

    try {
      if (process.env.NODE_ENV === 'development') {
        console.log("ログインページ: ログイン処理開始")
      }
      await login(email, password)
      if (process.env.NODE_ENV === 'development') {
        console.log("ログインページ: ログイン処理完了")
      }
      // ログイン成功時のリダイレクトは useEffect で処理される
    } catch (err: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error("ログインページ: ログインエラー:", err)
      }
      // エラーは useAuth フックで管理される
    } finally {
      setIsLoggingIn(false)
    }
  }

  // Google認証処理
  const handleGoogleLogin = async () => {
    // エラーをクリア
    resetError()
    setIsLoggingIn(true)

    try {
      if (process.env.NODE_ENV === 'development') {
        console.log("ログインページ: Google認証開始")
      }
      await loginWithGoogle()
      if (process.env.NODE_ENV === 'development') {
        console.log("ログインページ: Google認証処理完了")
      }
      // Google認証の場合はリダイレクトが発生する
    } catch (err: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error("ログインページ: Google認証エラー:", err)
      }
      // エラーは useAuth フックで管理される
      setIsLoggingIn(false)
    }
  }

  // 入力フィールドの変更時にエラーをクリア
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value)
    if (formErrors.email) {
      setFormErrors((prev) => ({ ...prev, email: undefined }))
    }
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value)
    if (formErrors.password) {
      setFormErrors((prev) => ({ ...prev, password: undefined }))
    }
  }

  // 初期化中の表示
  if (!initialized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-bold text-center mb-6">認証システム初期化中...</h1>
          <div className="animate-pulse bg-gray-200 rounded-md h-4 w-full mb-4"></div>
          <div className="animate-pulse bg-gray-200 rounded-md h-4 w-3/4 mb-4"></div>
          <div className="animate-pulse bg-gray-200 rounded-md h-4 w-1/2"></div>
        </div>
      </div>
    )
  }

  // リダイレクト中の表示
  if (redirecting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-2xl font-bold mb-6">ダッシュボードに移動中...</h1>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-md">
        {/* ヘッダー */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">ログイン</h1>
          <p className="text-gray-600">書類管理システムにアクセス</p>
          <p className="text-sm text-blue-600 mt-1">Supabase認証を使用</p>
        </div>

        {/* エラーメッセージ */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 relative">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm">{error}</p>
              </div>
              <button
                onClick={resetError}
                className="ml-3 flex-shrink-0 text-red-400 hover:text-red-600"
                aria-label="エラーを閉じる"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* ログインフォーム */}
        <div className="bg-white shadow-lg rounded-lg px-8 pt-6 pb-8 mb-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* メールアドレス */}
            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="email">
                メールアドレス
              </label>
              <input
                className={`w-full px-3 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  formErrors.email ? "border-red-300 bg-red-50" : "border-gray-300"
                }`}
                id="email"
                type="email"
                placeholder="example@email.com"
                value={email}
                onChange={handleEmailChange}
                disabled={isLoggingIn}
                autoComplete="email"
                required
              />
              {formErrors.email && <p className="mt-1 text-sm text-red-600">{formErrors.email}</p>}
            </div>

            {/* パスワード */}
            <div>
              <label className="block text-gray-700 text-sm font-semibold mb-2" htmlFor="password">
                パスワード
              </label>
              <input
                className={`w-full px-3 py-2 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  formErrors.password ? "border-red-300 bg-red-50" : "border-gray-300"
                }`}
                id="password"
                type="password"
                placeholder="パスワードを入力"
                value={password}
                onChange={handlePasswordChange}
                disabled={isLoggingIn}
                autoComplete="current-password"
                required
              />
              {formErrors.password && <p className="mt-1 text-sm text-red-600">{formErrors.password}</p>}
            </div>

            {/* ログインボタン */}
            <button
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              type="submit"
              disabled={isLoggingIn}
            >
              {isLoggingIn ? (
                <div className="flex items-center justify-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  ログイン中...
                </div>
              ) : (
                "ログイン"
              )}
            </button>

            {/* 区切り線 */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">または</span>
              </div>
            </div>

            {/* Googleログインボタン */}
            <button
              className="w-full bg-white hover:bg-gray-50 disabled:bg-gray-100 text-gray-700 font-semibold py-3 px-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors flex items-center justify-center"
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
            >
              <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
                <path fill="none" d="M1 1h22v22H1z" />
              </svg>
              Googleでログイン
            </button>
          </form>
        </div>

        {/* 新規登録リンク */}
        <div className="text-center">
          <p className="text-gray-600">
            アカウントをお持ちでない場合は{" "}
            <Link href="/register" className="text-blue-600 hover:text-blue-800 font-semibold">
              新規登録
            </Link>
          </p>
        </div>

        {/* デバッグ情報（開発時のみ表示） */}
        {process.env.NODE_ENV === "development" && (
          <div className="mt-8 p-4 border rounded-lg bg-gray-50">
            <details>
              <summary className="text-sm font-semibold mb-2 cursor-pointer">デバッグ情報</summary>
              <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">{debugInfo}</pre>
            </details>
          </div>
        )}
      </div>
    </div>
  )
}
