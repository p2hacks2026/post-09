# CI

GitHub Actions で、型の検査、lint、使われていないコードの検出、テストを実行します。設定はリポジトリの直下の `.github/workflows/bikkuri-mark.yml` にあり、コマンドは `apps/bikkuri-mark/` で実行します。

ビルドとデプロイは CI では行いません。どちらも Workers Builds が GitHub 連携で、push のたびに行います（[deploy.md](deploy.md)）。そのため、CI に Cloudflare の API トークンなどの秘密情報は要りません。

## 実行するとき

- 既定のブランチ（`main`）への push
- プルリクエスト（作ったときと、push したとき）

push とプルリクエストでは、`apps/bikkuri-mark/`、直下の `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、CI の設定のどれかが変わったときだけ実行します。
- Actions の画面から手で実行したとき（`workflow_dispatch`）

同じブランチで新しく実行が始まると、前の実行は取り消されます。

## ジョブ

4 つのジョブは並んで動きます。

| ジョブ | 実行するコマンド | 確かめること |
|---|---|---|
| Check | `pnpm typecheck`、`pnpm lint`、`pnpm knip` | 型、lint のルール（[lint-rules.md](lint-rules.md)）、使われていないファイル、export、依存 |
| Unit test | `pnpm test`、`pnpm test:scripts` | Workers のランタイムでのテスト（[testing.md](testing.md)）と、`scripts/` のテスト |
| Migration check | `node scripts/check-migrations.ts` | PR で足したマイグレーションの SQL に、消す・変える文がないか。プルリクエストのときだけ動き、本番に適用する手順のチェックリストを PR にコメントする（[deploy.md](deploy.md) の「本番のマイグレーション」） |
| E2E test | `pnpm test:e2e` | ブラウザから画面と API を通しで動かすテスト（[testing.md](testing.md) の「処理の流れのテスト」） |

E2E が失敗したときは、Playwright の trace を `playwright-test-results` という名前の artifact に 7 日間残します。trace は失敗して再試行したテストについて記録されます（`playwright.config.ts` の `trace: "on-first-retry"`）。Actions の実行結果の画面から取り出して、`pnpm exec playwright show-trace <zip のパス>` で開きます。

## 準備の手順

Migration check 以外のジョブは、はじめに、直下の `.github/actions/setup/action.yml` で次を行います。Migration check は依存を使わないので、Node.js 24 だけを入れます。

1. pnpm を入れる。バージョンは直下の `package.json` の `packageManager` で決まる
2. Node.js 24 を入れる。Workers Builds のビルドの環境の既定（24 系）にそろえている
3. 直下で `pnpm install --frozen-lockfile` を実行し、直下の `pnpm-lock.yaml` のとおりにワークスペース全体の依存を入れる

Workers Builds の Node.js のバージョンを変えたときは、ここも同じバージョンに変えます。

## アクションのバージョン

`uses:` のアクションはタグではなくコミットの SHA で指定し、行の末尾にタグをコメントで書いています。タグは付け替えられるので、タグで指定すると、知らないうちにアクションの中身が変わることがあります。更新するときは、新しいタグのコミットの SHA とコメントを両方変えます。
