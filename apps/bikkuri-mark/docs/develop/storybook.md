# Storybook

画面のコンポーネントを、アプリから切り離して Storybook で表示します。使うのは `@storybook/react-vite` です。
Storybook にはデザインシステム（画面を作るときに使うデザインのルールとコンポーネント）の説明のページも置きます。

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
| `.storybook/main.ts` | story と説明のページの置き場、使うフレームワークとアドオン、サイドバーの並び順（`storySorts`）、Storybook の Vite の設定（`viteFinal`） |
| `.storybook/preview.ts` | すべての story に共通する設定。`src/index.css` を読み込むので、story でも Tailwind CSS のクラスを使える |
| `src/**/*.stories.tsx` | story。コンポーネントの隣に置く |
| `src/design-system/**/*.mdx` | デザインシステムの説明のページ。コンポーネントに結びつかないもの（コンセプト、原則、基本デザイン、デザインパターン、開発、参考文献） |
| `src/screen-flows/` | 画面の流れ。流れごとに、アプリの画面を並べて見る story と、画面ごとの story |
| `src/**/*.mdx` | コンポーネントの説明のページ。コンポーネントの隣に置く |
| `vite.config.ts` | `pnpm dev` で Storybook を起動するプラグインと、`/storybook/` のプロキシ |

Storybook はプロジェクトの `vite.config.ts` を読み込むので、`@app/*` などの import のエイリアスは画面と同じく使えます。`.storybook/` は `tsconfig.app.json` に含めてあり、`pnpm typecheck` で型を検査します。

## story を足す

コンポーネントの隣に `<コンポーネント名>.stories.tsx` を置きます。`src/App.stories.tsx` が例です。

## 画面の流れを見る

サイドバーの「画面の流れ」で、入力や画面の移動をせずに、アプリの画面を流れごとに見られます。流れの「全体」は、すべての画面をスマートフォンの大きさで並べます。画面の名前を押すと、その画面だけを新しいタブで開きます。画面はそのまま操作でき、続きの画面に移ります。

- 画面はアプリと同じコンポーネントです。`src/screen-flows/screen.tsx` の `Screen` に、開く URL と、入力の途中から始めるときの値を渡します
- `/api/v1/marks` は `src/screen-flows/mock-marks-api.ts` の見本が応答するので、操作しても D1 には登録されません
- 画面を足すときは、流れの `*.stories.tsx` に story を足し、同じファイルの `All` にも story の ID と名前を足します

## 説明のページを書く

説明のページは MDX で書きます。`@storybook/addon-docs/blocks` の `Meta` の `title` で、サイドバーのどこに出すかを決めます。

```mdx
import { Meta } from "@storybook/addon-docs/blocks";

<Meta title="基本デザイン/色" />

# 色
```

`src/design-system/introduction.mdx`（「はじめに」）に、デザインシステムの構成を書いています。ページを足したり分類を変えたりしたら、この構成と、`.storybook/main.ts` の `storySorts` の並び順も直します。`storySorts` にないページは分類の最後に並びます。

本文には GitHub の Markdown の表とチェックリストも使えます。MDX の標準はこれらを解釈しないので、`.storybook/main.ts` で `remark-gfm` を足しています。
