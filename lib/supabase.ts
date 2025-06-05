import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Supabaseクライアントをシングルトンパターンで作成
let supabaseClient: any = null

export function getSupabaseClient() {
  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  }
  return supabaseClient
}

// 便利な関数をエクスポート
export const supabase = getSupabaseClient()

// データベースとAuthのインスタンスを取得
export function getAuth() {
  return supabase.auth
}

export function getDb() {
  return supabase
}

// 初期化状態を確認
export function isInitialized() {
  return !!supabaseClient
}
