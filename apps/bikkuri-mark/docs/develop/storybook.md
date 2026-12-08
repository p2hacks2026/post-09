# Storybook

画面のコンポーネントを、アプリから切り離して Storybook で表示します。使うのは `@storybook/react-vite` です。

## 開発中に見る

`pnpm dev` を実行すると、画面の開発サーバーと一緒に Storybook の開発サーバー（ポート 6006）も起動します。Storybook は画面と同じ `http://localhost:5173/storybook/` で見られます。画面と同じオリジンなので、Storybook から `/api/` を呼ぶと Worker に届きます。

`pnpm dev` の中では次のように動きます。

- `vite.config.ts` のプラグイン `storybook-dev-server` が `storybook dev` を起動し、`pnpm dev` を止めると一緒に止まります
- 画面の開発サーバーは `/storybook/` の下を 6006 へプロキシします。`/storybook` は `/storybook/` へ転送します
- Storybook の Vite は開発時だけ `base` を `/storybook/` にします。story を表示する iframe は `/@vite/client` のような絶対パスでファイルを読むので、`base` を変えないと画面の開発サーバーのファイルと区別できません
- Storybook も `vite.config.ts` を読み込むので、`.storybook/main.ts` の `viteFinal` で、このプラグインとプロキシを Storybook の Vite から外します。プラグインは、環境変数 `STORYBOOK_DEV_SERVER_CHILD` が付いたプロセスでは動きません
- story は Worker を使わないので、`cloudflare()` のプラグインも Storybook の Vite から外します。Storybook の中では workerd が起動しません

Storybook だけを起動するときは `pnpm storybook` を使います。`http://localhost:6006` で見られますが、Worker は動かないので、Storybook から `/api/` を呼んでも Worker には届きません。

## 配信のされ方

`pnpm build` は、画面をビルドしたあとに Storybook をビルドし、`dist/client/storybook/` に出力します。`dist/client/` は Workers の静的アセットとしてアップロードされるので、Storybook は画面と同じ Worker の `/storybook/` で配信されます。`pnpm preview` で動かしたときも同じです。

- 静的アセットとして返すので、リクエストは `worker/` のコードを通りません。誰が見られるかは Worker の外（Cloudflare Access など）で決めます
- `/storybook/` は画面と同じオリジンなので、ビルドした Storybook からは `/api/` を呼べます
- 静的アセットは `.html` を付けない URL へ転送します（`html_handling` の既定の動作）。たとえば `/storybook/iframe.html?id=...` は `/storybook/iframe?id=...` へ転送されます。クエリは引き継がれるので、Storybook は動きます
- `vite build` は `dist/client/` を空にしてから出力します。そのため、Storybook のビルドは `vite build` のあとに実行します

## ファイルの構成

| ファイル | 内容 |
|---|---|
| `.storybook/main.ts` | story の置き場、使うフレームワーク、Storybook の Vite の設定（`viteFinal`） |
| `.storybook/preview.ts` | すべての story に共通する設定。`src/index.css` を読み込むので、story でも Tailwind CSS のクラスを使える |
| `src/**/*.stories.tsx` | story。コンポーネントの隣に置く |
| `vite.config.ts` | `pnpm dev` で Storybook を起動するプラグインと、`/storybook/` のプロキシ |

Storybook はプロジェクトの `vite.config.ts` を読み込むので、`@app/*` などの import のエイリアスは画面と同じく使えます。`.storybook/` は `tsconfig.app.json` に含めてあり、`pnpm typecheck` で型を検査します。

## story を足す

コンポーネントの隣に `<コンポーネント名>.stories.tsx` を置きます。`src/App.stories.tsx` が例です。
