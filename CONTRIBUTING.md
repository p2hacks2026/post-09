# 開発の手引き

README.md は提出用のアピールシートです。開発のための情報はこのファイルに書きます。

## 必要なもの

- Node.js 24（バージョンは `.node-version` に書いてあります。fnm、mise、nodenv などはこのファイルを読んで切り替えます）
- pnpm 12（バージョンは `package.json` の `packageManager` に書いてあります）

pnpm が入っていなければ、次のどちらかで入れます。

```sh
corepack enable          # Node.js に付いてくる corepack を使う
npm install -g pnpm@12   # corepack を使わない
```

ほかのバージョンの pnpm が入っていても、このリポジトリの中では `packageManager` のバージョンに切り替わります。

## はじめに

```sh
pnpm install
```

Node.js のバージョンが 24 でないと、install は止まります（`pnpm-workspace.yaml` の `engineStrict`）。

## フォルダの分け方

pnpm の workspace（モノレポ）です。

```text
apps/       動かすもの（画面、API サーバーなど）。1 つのフォルダが 1 つのパッケージ
packages/   apps/ の間で共有するコード
```

フォルダを作り、その中に `package.json` を置くと、workspace のパッケージとして扱われます。
ほかのパッケージを依存に入れるときは、バージョンに `workspace:*` と書きます。

```json
{
  "dependencies": {
    "@post-09/shared": "workspace:*"
  }
}
```

## よく使うコマンド

ルートで実行すると、すべてのパッケージの同じ名前のスクリプトを実行します。スクリプトのないパッケージは飛ばします。

| コマンド | 実行するスクリプト |
|---|---|
| `pnpm build` | 各パッケージの `build` |
| `pnpm typecheck` | 各パッケージの `typecheck` |
| `pnpm lint` | 各パッケージの `lint` |
| `pnpm test` | 各パッケージの `test` |

1 つのパッケージだけで実行するときは `--filter` を使います。

```sh
pnpm --filter <パッケージ名> dev
pnpm --filter <パッケージ名> add <依存>
```

## CI

GitHub Actions（`.github/workflows/ci.yml`）が、`main` への push とプルリクエストのたびに `pnpm typecheck`、`pnpm lint`、`pnpm test` を実行します。
CI で確かめてほしいものは、パッケージの `package.json` に上の名前のスクリプトとして書きます。

## 改行と文字コード

テキストは UTF-8、改行は LF にそろえます（`.editorconfig`、`.gitattributes`）。エディタが EditorConfig に対応していれば自動でそろいます。
