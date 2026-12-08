# テストの方針

どの層に、どのテストを書くかを決めます。テストの道具と置き場は、下の「テストの書き方」にあります。

テストは型と lint で確かめられないことにだけ書きます。AI エージェントにコードを書かせると、型が確かめていることまでテストに書き、テストの量と実行の時間が増えやすいためです。

## 層ごとのテスト

| 層 | テスト | 書くこと |
|---|---|---|
| domain | 必ず書く（`pnpm lint` が求める） | 判断の決まり。値を渡して、返る値を確かめる。D1 もモックも使わない |
| service | D1 の読み書きの条件を確かめたいときだけ書く | 検索の条件や並び順など、SQL の組み立てが正しいか。`env.DB` を使う |
| ユースケース | 原則として書かない | 読む、判断する、書くの組み立ては、処理の流れのテストで確かめる |
| ハンドラー | 型で確かめられない応答だけ書く | 失敗ごとのステータス（`onError` の対応）など |
| 処理の流れ | 画面からの主な操作ごとに書く | 画面の操作から、D1 の読み書きと表示までが、通しで動くか |
| コンポーネント（`src/components/`） | 説明ページ（コンポーネントと同じディレクトリの `*.mdx`）に書いた要件のうち、満たさないと利用者が目的の操作をできなくなり、期待する結果をテストのアサーションで書けるものだけ書く | 操作や props に応じて変わる DOM の内容と状態（`disabled` など）、アクセシブルネーム、説明ページで数値を指定したレイアウト（例: テキストボックスの幅が 360px のとき、140 字がスクロールせずに収まる）。デザインの良し悪しとユーザビリティは、Storybook で目視で確認する。HTML 要素やライブラリが標準で持つ機能（`textarea` に文字を入力できることなど）と、実装の詳細（クラス名など）はテストしない。E2E テストで Storybook の story を開いて確かめる |

ハンドラーの応答の形はテストに書きません。画面からの呼び方は Hono RPC の型が確かめ、応答の本文はルートの定義のスキーマで実行するときに検証します（[api.md](api.md) の「ルートを足す」）。

## 処理の流れのテスト

処理の流れはブラウザを動かすテスト（E2E）で確かめます。道具は Playwright で、`pnpm test:e2e` で実行します。

- テストは `e2e/*.test.ts` に置く
- `pnpm test:e2e` は、`vite build` でビルドした画面と Worker と、`dist/client/storybook` にビルドした Storybook を `vite preview` で動かし、Chromium で開く（`playwright.config.ts`）
- コンポーネントのテストは、`/storybook/iframe.html?id=<story の id>&viewMode=story` を開く（`e2e/step-indicator.test.ts`）
- `pnpm test:e2e:dev` は、ビルドもサーバーの起動もせず、起動済みの dev サーバー（`http://localhost:5173`）につなぐ。ファイルを指定すると、そのテストだけを実行する
- Chromium は初めて使う前に `pnpm exec playwright install chromium` で入れる
- 画面の要素は `getByRole` などで、利用者から見える役割と名前で探す

## テストを足すとき

- 1 つのテストでは 1 つの決まりを確かめる
- 型が保証していること（引数の型、応答のプロパティの有無）は確かめない
- 同じ決まりを、層を変えて何度も確かめない。決まりは domain のテストで確かめ、流れのテストでは通しで動くことだけを確かめる

## テストの書き方

`pnpm test` は `worker/**/*.test.ts` と `shared/**/*.test.ts` を Workers のランタイムで実行します（`@cloudflare/vitest-plugin`。設定は `vitest.config.ts`）。API のテストからは `cloudflare:workers` の `exports.default.fetch` で Worker にリクエストを送ります。

```ts
import { exports } from 'cloudflare:workers'

const res = await exports.default.fetch('http://localhost/api/v1/status')
```

RPC のクライアントをテストで使うときは、`hc` の `fetch` を `exports.default.fetch` に向けます。例は `worker/interfaces/server.test.ts` にあります。

ユースケースは Hono を通さずに、関数を直接呼んでテストします（`worker/platform/get.test.ts`）。

ルートごとの応答のテストはハンドラーの隣（`worker/interfaces/handlers/<機能名>.test.ts`）に置きます。`worker/interfaces/server.test.ts` と `worker/interfaces/openapi.test.ts` には、どのルートがあっても成り立つこと（404、ドキュメント、RPC）だけを書き、個々のルートを名指ししません。名指しするのは、消さない前提の `/api/v1/status` だけです。こうしておくと、ルートを消すときにそのルートのテストも一緒に消せて、ほかのテストを直さずに済みます。
