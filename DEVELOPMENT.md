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
