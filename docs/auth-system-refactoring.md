# 認証システムのSupabaseへの移行

## 変更概要

FirebaseからSupabaseに認証システムを完全に移行しました。

## 主な変更点

### 1. 認証プロバイダーの変更
- **Firebase Auth** → **Supabase Auth**
- より簡単な設定とより良いDeveloper Experience
- PostgreSQLデータベースとの統合

### 2. ファイル構成の変更

#### 削除されたファイル
- `lib/firebase.ts` - Firebase設定ファイル

#### 新規作成されたファイル
- `lib/supabase.ts` - Supabase設定ファイル
- `scripts/create-users-table.sql` - データベーステーブル作成スクリプト

#### 更新されたファイル
- `hooks/use-auth.tsx` - Supabase Auth用に完全書き換え
- `app/page.tsx` - Supabaseセッション情報に対応
- `app/login/page.tsx` - Supabase認証フローに対応

### 3. 環境変数の変更

#### 必要な環境変数
\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
\`\`\`

#### 不要になった環境変数（削除可能）
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`

### 4. 認証機能の改善

#### Supabaseの利点
1. **シンプルな設定**: 複雑な初期化処理が不要
2. **自動セッション管理**: セッションの永続化と自動更新
3. **PostgreSQLとの統合**: リレーショナルデータベースの利点
4. **Row Level Security**: データベースレベルでのセキュリティ
5. **リアルタイム機能**: 将来的にリアルタイム機能を簡単に追加可能

#### 実装された機能
- メール/パスワード認証
- Google OAuth認証
- 自動セッション管理
- ユーザーロール管理
- エラーハンドリング

### 5. データベース設計

#### usersテーブル
\`\`\`sql
CREATE TABLE users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
\`\`\`

#### セキュリティ機能
- Row Level Security (RLS) 有効
- ユーザーは自分のデータのみアクセス可能
- 新規ユーザー登録時の自動レコード作成

### 6. 認証フローの改善

#### 以前の問題点（Firebase）
- 複雑な初期化処理
- 非同期処理の競合状態
- タイムアウト処理の必要性
- 状態管理の複雑さ

#### 現在の解決策（Supabase）
- シンプルなクライアント初期化
- 自動的なセッション管理
- 確実な認証状態の監視
- 直感的なAPI

## セットアップ手順

### 1. Supabaseプロジェクトの作成
1. [Supabase](https://supabase.com)でアカウント作成
2. 新しいプロジェクトを作成
3. プロジェクトURLとAnon Keyを取得

### 2. 環境変数の設定
\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
\`\`\`

### 3. データベーステーブルの作成
`scripts/create-users-table.sql`のSQLを実行

### 4. Google OAuth設定（オプション）
1. Supabaseダッシュボードで認証設定
2. Google OAuth設定を有効化
3. リダイレクトURLを設定

## 今後の拡張可能性

### 1. 追加認証プロバイダー
- GitHub OAuth
- Discord OAuth
- Apple Sign-in

### 2. 高度な機能
- メール確認
- パスワードリセット
- 多要素認証 (MFA)

### 3. データベース機能
- リアルタイム更新
- ファイルストレージ
- Edge Functions

## トラブルシューティング

### よくある問題
1. **環境変数が設定されていない**
   - `.env.local`ファイルを確認
   - 環境変数名が正しいか確認

2. **データベーステーブルが存在しない**
   - SQLスクリプトを実行
   - Supabaseダッシュボードでテーブルを確認

3. **OAuth認証が動作しない**
   - リダイレクトURLの設定を確認
   - プロバイダー設定を確認

### デバッグ方法
- ブラウザのコンソールでエラーを確認
- Supabaseダッシュボードでログを確認
- デバッグ情報を画面で確認
