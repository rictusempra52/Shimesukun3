"use client"

import { useEffect, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"

export default function Home() {
  const { user, session, loading, initialized, error, resetError } = useAuth()
  const router = useRouter()
  const [renderCount, setRenderCount] = useState(0)
  const [redirecting, setRedirecting] = useState(false)

  // レンダリング回数をカウント
  useEffect(() => {
    setRenderCount((prev) => prev + 1)
  }, [])

  // デバッグ情報を更新（開発環境のみ）
  const debugInfo = useMemo(() => {
    if (process.env.NODE_ENV !== 'development') return ''
    
    return JSON.stringify(
      {
        user: user ? { id: user.id, email: user.email } : null,
        session: session ? { access_token: session.access_token ? "存在" : "なし" } : null,
        loading,
        initialized,
        error,
        renderCount,
        redirecting,
        timestamp: new Date().toISOString(),
      },
      null,
      2,
    )
  }, [user, session, loading, initialized, error, renderCount, redirecting])

  // 3秒後に強制的にログインページにリダイレクト
  useEffect(() => {
    // 既にリダイレクト中の場合は何もしない
    if (redirecting) return

    const timeoutId = setTimeout(() => {
      if (!user && !redirecting) {
        if (process.env.NODE_ENV === 'development') {
          console.log("ホームページ: 3秒経過したため、ログインページに強制リダイレクト")
        }
        setRedirecting(true)
        router.push("/login")
      }
    }, 3000)

    return () => clearTimeout(timeoutId)
  }, [router, redirecting, user])

  // 認証状態に基づいてリダイレクト
  useEffect(() => {
    // 既にリダイレクト中の場合は何もしない
    if (redirecting) return

    if (process.env.NODE_ENV === 'development') {
      console.log("ホームページ: 認証状態チェック", { user: !!user, loading, initialized })
    }

    if (initialized) {
      if (user) {
        if (process.env.NODE_ENV === 'development') {
          console.log("ホームページ: ユーザーが認証済み、ダッシュボードへリダイレクト")
        }
        setRedirecting(true)
        router.push("/dashboard")
      } else if (!loading) {
        if (process.env.NODE_ENV === 'development') {
          console.log("ホームページ: ユーザーが未認証、ログインページへリダイレクト")
        }
        setRedirecting(true)
        router.push("/login")
      }
    }
  }, [user, loading, initialized, router, redirecting])

  // 直接ログインページに移動するボタン
  const goToLoginPage = () => {
    setRedirecting(true)
    router.push("/login")
  }

  // エラーがある場合の表示
  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-bold text-red-600 mb-4">エラーが発生しました</h1>
        <p className="mb-8">{error}</p>

        <div className="w-full max-w-md p-4 border rounded-md bg-gray-50 mb-6">
          <h2 className="text-lg font-semibold mb-2">デバッグ情報:</h2>
          <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">{debugInfo}</pre>
        </div>

        <div className="flex flex-col gap-4 w-full max-w-md">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            ページを再読み込み
          </button>

          <button onClick={resetError} className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600">
            エラーをクリア
          </button>

          <button onClick={goToLoginPage} className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600">
            ログインページに移動
          </button>
        </div>
      </div>
    )
  }

  // ローディング中の表示
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <h1 className="text-2xl font-bold mb-4">ログイン情報を確認中...</h1>
      <div className="animate-pulse bg-gray-200 rounded-md h-4 w-48 mb-8"></div>

      <div className="w-full max-w-md p-4 border rounded-md bg-gray-50 mb-6">
        <h2 className="text-lg font-semibold mb-2">デバッグ情報:</h2>
        <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">{debugInfo}</pre>
      </div>

      <div className="flex flex-col gap-4 w-full max-w-md">
        <button
          onClick={goToLoginPage}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          disabled={redirecting}
        >
          {redirecting ? "リダイレクト中..." : "ログインページに直接移動"}
        </button>

        <p className="text-sm text-gray-500 text-center mt-2">
          {redirecting ? "リダイレクト中..." : "3秒後に自動的にログインページに移動します"}
        </p>
      </div>
    </div>
  )
}
