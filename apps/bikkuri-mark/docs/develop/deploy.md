# デプロイ

Cloudflare の Workers Builds で、GitHub のリポジトリから Worker をビルドしてデプロイします。リポジトリに push すると、Cloudflare がビルドを始めます。

公式の資料: [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)

## 流れ

push のたびに、Workers Builds は次の順に動きます。

1. リポジトリを取得して、依存を入れる。lockfile（リポジトリの直下の `pnpm-lock.yaml`）があるので pnpm を使う。pnpm のバージョンは `package.json` の `packageManager` で決まる
2. ビルドコマンド `pnpm run build` を実行する。型の検査、画面と API のビルド、Storybook のビルドが行われる
3. 本番のブランチなら、デプロイコマンド `pnpm run cf-deploy` で、本番の D1 を用意してから Worker を更新する。ほかのブランチなら、プレビューのコマンド `pnpm run cf-preview` で、プレビュー用の D1 を用意してからプレビューを作る（「D1 の用意とマイグレーション」）

`wrangler deploy` は、手順 2 で `vite build` が作った設定とファイルをアップロードします。

- `vite build` は、`wrangler.jsonc` をもとに、`dist/` の下に Worker の `wrangler.json` を作る。`vars`、`observability`、`assets` の設定などは、この中に引き継がれる。`assets.directory` は画面の出力先 `dist/client/` を指す
- 同時に `.wrangler/deploy/config.json` を作り、`wrangler deploy` が上の `wrangler.json` を読むようにする
- Storybook は `dist/client/storybook/` に出力されるので、画面と一緒に静的アセットとしてアップロードされる

## Workers Builds の設定

Cloudflare のダッシュボードで、Workers & Pages から設定します。

- 新しく作るとき: Create application → GitHub を選び、このリポジトリを選ぶ
- 既にある Worker につなぐとき: Worker の Settings → Builds → Connect

GitHub 側では、Cloudflare Workers & Pages の GitHub App がこのリポジトリにアクセスできるようにします。

| 項目 | 値 | 理由 |
|---|---|---|
| Worker の名前 | `wrangler.jsonc` の `name` と同じ名前 | 違うと、Workers Builds はダッシュボードの名前でデプロイし、`name` をそろえるプルリクエストを作ろうとする |
| 本番のブランチ | リポジトリの既定のブランチ | |
| ビルドコマンド | `pnpm run build` | `vite build` が、デプロイコマンドの読む `dist/` と `.wrangler/deploy/config.json` を作る |
| デプロイコマンド | `pnpm run cf-deploy` | 本番の D1 を用意してから、Worker をデプロイする。マイグレーションは適用しない（「本番のマイグレーション」） |
| プレビューのコマンド | `pnpm run cf-preview` | プレビュー用の D1 を用意してから、プレビューを作る。本番以外のブランチで使う |
| ルートディレクトリ | `apps/bikkuri-mark` | `wrangler.jsonc` がここにある。ビルドとデプロイのコマンドもここで実行される |

### ビルドの環境

- Node.js: ビルドの環境の既定（24 系）を使う。変えるときは、ビルド変数 `NODE_VERSION` か `.node-version` で指定する
- pnpm: `package.json` の `packageManager` のバージョンを Corepack で使う。ビルド変数 `PNPM_VERSION` より `packageManager` が優先される

詳しくは [Build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/) を参照してください。

### 変数

Worker が実行時に読む変数は、`wrangler.jsonc` の `vars` に書きます（今は `MODE` だけ）。デプロイのたびに、この値で上書きされます。

## D1 の用意とマイグレーション

本番とプレビューは、別々の D1 を使います。`wrangler.jsonc` には、どちらも `database_name` だけを書き、`database_id` は書きません。

| 使う場所 | 設定 | D1 の名前 |
|---|---|---|
| 本番 | `d1_databases` | `bikkuri-mark` |
| プレビュー（本番以外のブランチ） | `previews.d1_databases` | `bikkuri-mark-preview` |

プレビューは本番の設定を引き継がないので、D1 と変数を `previews` に書いています（[Previews の Configuration](https://developers.cloudflare.com/workers/previews/configuration/)）。すべてのプレビューがプレビュー用の 1 つの D1 を使います。

デプロイコマンド（`pnpm run cf-deploy`）とプレビューのコマンド（`pnpm run cf-preview`）は、デプロイの前に `scripts/d1-prepare.ts` を実行します。このスクリプトは本番かプレビューの D1 について、次のことを行います。

1. 同じ名前の D1 を Cloudflare のアカウントから探し、なければ作る
2. その D1 の ID を、`vite build` が出力した `wrangler.json` に書き込む。リポジトリの `wrangler.jsonc` は書き換えない
3. プレビューのときだけ、`worker/db/migrations/` の、まだ適用していないマイグレーションを適用する。マイグレーションが成功したときだけ、プレビューを作る

本番の D1 には、デプロイのときにマイグレーションを適用しません。次の「本番のマイグレーション」のとおりに、マージの前に手で適用します。

## 本番のマイグレーション

本番の D1 へのマイグレーションは、人が SQL を確かめてから、手で適用します。マージするだけで、列や表を消す SQL が本番に当たらないようにするためです。

`worker/db/migrations/` に `.sql` を足した PR では、CI の Migration check のジョブが次のことを行います（[ci.md](ci.md)）。

- 足した SQL に、`DROP`、`RENAME`、表の作り直し（`__new_` で始まる表）、`UPDATE`、`DELETE`、`NOT NULL` で `DEFAULT` のない `ADD COLUMN` があれば、ジョブを失敗させる
- 検査の結果と、本番に適用する手順のチェックリストを、PR にコメントする

チェックリストの手順に従い、マージの前に `apps/bikkuri-mark` で `pnpm db:migrate:remote` を実行して、本番の D1 に適用します。マージするとすぐにデプロイされ、新しいコードが新しいテーブルの形を前提に動き始めるためです。適用している間は、本番の D1 が応答しないことがあります。

D1 はデプロイのときに作られるので、テンプレートをコピーしたあと、D1 を作る作業は要りません。D1 の名前を変えるときは、`wrangler.jsonc` の 2 つの `database_name` を変えます。

## デプロイする前に手元で確かめる

Workers Builds はコミットされたファイルでビルドします。同じ条件で確かめるには、コミットを別のディレクトリに clone して、CI と同じようにビルドします。

```sh
dir=$(mktemp -d)
git clone . "$dir/repo"
cd "$dir/repo"
CI=true pnpm install --frozen-lockfile
cd apps/bikkuri-mark
CI=true pnpm run build
```

ビルドのあと、次がそろっていることを確かめます。

- `.wrangler/deploy/config.json` の `configPath` が `dist/` の下の Worker の `wrangler.json` を指している
- `dist/client/index.html` と `dist/client/storybook/index.html` がある
- その `wrangler.json` の `name` が `wrangler.jsonc` の `name` と同じで、`vars.MODE` が `prod`
- その `wrangler.json` の `d1_databases` の `migrations_dir` が `worker/db/migrations` を指している

テストと lint は、Workers Builds ではなく GitHub Actions の CI が実行します（[ci.md](ci.md)）。

## デプロイのあとに確かめる

ビルドの結果とログは、Worker の Deployments → View build history から見られます。GitHub でも、コミットのチェックと、プルリクエストへのコメントに結果が出ます。

デプロイされた URL（`workers.dev` など）で、次を開きます。

| パス | 期待する結果 |
|---|---|
| `/` | 画面が表示される |
| `/api/v1/status` | `{"status":"ok"}` が返る |
| `/api/v1/docs` | API のドキュメントが表示される |
| `/storybook/` | Storybook が表示される |

`/api/v1/docs` と `/storybook/` は本番でも公開されます。見せる相手を限るときは、[urls-and-access.md](urls-and-access.md) の「アクセスの制限」のとおりに設定します。

## ビルドが失敗したとき

よくある原因は次のとおりです。ほかの原因は [Troubleshooting builds](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/) を参照してください。

| 症状 | 原因と対処 |
|---|---|
| `Missing entry-point` | ルートディレクトリが違い、`wrangler.jsonc` が見つからない |
| デプロイは成功したが、画面が 404 か空白になる | ビルドコマンドが `pnpm run build` になっているかを確かめる |
| ビルドが途中で止まる | ビルドの上限は 20 分 |
