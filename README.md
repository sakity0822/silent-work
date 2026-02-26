# Silent Work

人と話さず、AIだけで仕事ができるワークプラットフォーム

## 概要

Silent Work は、対人コミュニケーションが苦手なワーカーが、人と一切やり取りせずに仕事を受注・質問・納品・報酬受取まで完結できるWebアプリです。

## 技術スタック

| レイヤー | 技術 |
|---|---|
| フロントエンド | Next.js 14 (App Router) + Tailwind CSS |
| バックエンド | Node.js + Express |
| ORM | Prisma |
| DB | PostgreSQL |
| ストレージ | AWS S3 |
| AI | OpenAI GPT-4 |
| 認証 | JWT (MVP) / Firebase Auth (本番) |
| 決済 | Stripe Connect |

## ディレクトリ構成

```
silent-work/
├── backend/          # Express API サーバー
│   ├── prisma/       # DB スキーマ・マイグレーション
│   └── src/
│       ├── routes/   # API エンドポイント
│       ├── services/ # OpenAI・Stripe 連携
│       └── middleware/
├── frontend/         # Next.js アプリ
│   └── src/
│       ├── app/      # App Router ページ
│       └── components/
└── docker-compose.yml
```

## ロール

- **ワーカー**: タスク受注・作業・納品・報酬受取
- **クライアント**: タスク登録・確認・完了処理
- **AI エージェント**: 両者の仲介・翻訳・FAQ応答

## ローカル起動

```bash
# DB 起動
docker-compose up -d

# バックエンド
cd backend && npm install && npm run dev

# フロントエンド
cd frontend && npm install && npm run dev
```

## 環境変数

`.env.example` を参照してください。
