# bikkuri-mark

Cloudflare Workers で動く Web アプリケーションのテンプレートです。React の画面と、Hono で書いた API と、画面のコンポーネントの Storybook を、1 つの Worker で配ります。

- 画面: React、Vite（`src/`）
- 画面のスタイル: Tailwind CSS（`src/index.css` で読み込む）
- API: Hono、Zod、`@hono/zod-openapi`（`worker/`）
- 画面から API を呼ぶクライアント: Hono RPC（`hono/client`）
- コンポーネントの一覧とデザインシステム: Storybook（`/storybook/`）

API のルートは Zod のスキーマで入力と出力を定義します。この定義から、入力の検証、OpenAPI のドキュメント、画面から呼ぶときの型が作られます。

## 始め方

Node.js と pnpm を使います。pnpm のバージョンは `package.json` の `packageManager` に書いてあります。

このアプリはリポジトリの pnpm ワークスペースの 1 パッケージです。依存はリポジトリの直下の `pnpm-lock.yaml` で管理します。下のコマンドは `apps/bikkuri-mark/` で実行します。

```sh
pnpm install
pnpm dev
```

`pnpm dev` で開発サーバーが起動します。表示された URL を開くと画面が出ます。API のドキュメントは `/api/v1/docs` で見られます。

## コマンド

| コマンド | 内容 |
|---|---|
| `pnpm dev` | 開発サーバーを起動する。Storybook も `/storybook/` で見られる |
| `pnpm storybook` | Storybook の開発サーバーだけを起動する |
| `pnpm test` | API のテストを Workers のランタイムで実行する |
| `pnpm test:e2e` | ビルドした画面と API を動かし、ブラウザで通しのテスト（`e2e/`）を実行する |
| `pnpm test:e2e:dev` | 起動済みの開発サーバー（`localhost:5173`）に対して、通しのテストを実行する |
| `pnpm test:scripts` | `scripts/` のテストを Node.js で実行する |
| `pnpm typecheck` | 画面と API の型を検査する。画面からの API の呼び方が API の定義と食い違うと、ここでエラーになる |
| `pnpm lint` | ESLint を実行する |
| `pnpm knip` | 使われていないファイル、export、依存を探す。サンプルを消したあとの消し忘れも見つかる |
| `pnpm build` | 型を検査してから、画面と API と Storybook をビルドする |
| `pnpm preview` | ビルドした結果を手元で動かす |
| `pnpm cf-typegen` | `wrangler.jsonc` から `worker-configuration.d.ts` の型を作り直す |
| `pnpm db:generate` | `worker/db/schema.ts` から、D1 のマイグレーションの SQL を `worker/db/migrations/` に作る |
| `pnpm db:migrate:local` | 手元の D1 に、まだ適用していないマイグレーションを適用する |
| `pnpm db:migrate:remote` | 本番の D1 に、まだ適用していないマイグレーションを適用する。マージの前に手で実行する（[deploy.md](docs/develop/deploy.md) の「本番のマイグレーション」） |
| `pnpm cf-deploy` | 本番の D1 を用意し（なければ作る）、Worker をデプロイする。マイグレーションは適用しない。Workers Builds のデプロイコマンドに設定する |
| `pnpm cf-preview` | プレビュー用の D1 を用意し、マイグレーションを適用して、プレビューを作る。Workers Builds のプレビューのコマンドに設定する |

## 型の検査の設定

画面（`tsconfig.app.json`）、API（`tsconfig.worker.json`）、Vite などの設定ファイル（`tsconfig.node.json`）の型の検査は、どれも `tsconfig.base.json` の設定を引き継ぎます。`strict`（TypeScript 6 の既定）に加えて、次の設定を有効にしています。

| 設定 | コードを書くときに変わること |
|---|---|
| `noUncheckedIndexedAccess` | 配列やレコードを添字で読んだ値は `undefined` を含む型になる。使う前に `undefined` でないことを確かめる |
| `exactOptionalPropertyTypes` | 省略できるプロパティ（`name?: string`）に、`undefined` を明示して入れられない。入れたいときは型を `name?: string \| undefined` にする |
| `noImplicitOverride` | 親クラスのメソッドを上書きするときは `override` を付ける |
| `noUncheckedSideEffectImports` | 値を受け取らない import（`import "./x"`）でも、見つからないファイルはエラーになる |

## 仕様

仕様は [docs/spec/index.md](docs/spec/index.md) からたどれます。

## 開発の資料

| 資料 | 内容 |
|---|---|
| [docs/develop/api.md](docs/develop/api.md) | API の層の分け方とファイルの構成、ルートの足し方、画面からの呼び方、セキュリティのヘッダーと CSRF |
| [docs/develop/usecase-and-handler.md](docs/develop/usecase-and-handler.md) | ユースケースの結果と失敗を Effect で表す書き方と、ハンドラーの書き方 |
| [docs/develop/database.md](docs/develop/database.md) | D1 のテーブルの足し方と、読み書きする処理の書き方 |
| [docs/develop/error-responses.md](docs/develop/error-responses.md) | エラーの応答（problem document）の形と、場合ごとのステータス |
| [docs/develop/lint-rules.md](docs/develop/lint-rules.md) | `pnpm lint` が確かめること |
| [docs/develop/testing.md](docs/develop/testing.md) | どの層にどのテストを書くかと、テストの書き方 |
| [docs/develop/routing.md](docs/develop/routing.md) | 画面のルートの足し方、パスの引数とクエリの読み方、画面の移り方 |
| [docs/develop/storybook.md](docs/develop/storybook.md) | Storybook の起動、配信のされ方、story とデザインシステムの説明のページの足し方 |
| [docs/develop/ci.md](docs/develop/ci.md) | GitHub Actions で実行する検査とテスト |
| [docs/develop/deploy.md](docs/develop/deploy.md) | GitHub 連携（Workers Builds）でのデプロイの設定、デプロイの前後に確かめること |
| [docs/develop/urls-and-access.md](docs/develop/urls-and-access.md) | 公開する URL（workers.dev、独自ドメイン）と、Cloudflare Access でのアクセスの制限 |
