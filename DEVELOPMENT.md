# 開発の手引き

## 必要なもの

- Node.js 24
- pnpm 12

## パッケージの置き場所

pnpm の workspace です。`package.json` を置いたフォルダがパッケージになります。

```text
apps/       動かすもの（画面、API サーバーなど）
packages/   apps/ の間で共有するコード
```

## CI

GitHub Actions が、`main` への push とプルリクエストのたびに、各パッケージの `typecheck`、`lint`、`test` のスクリプトを実行します。CI で検査したいものは、パッケージの `package.json` にこの名前のスクリプトとして書きます。手元ではルートで `pnpm typecheck` などを実行すると、同じものを実行できます。
