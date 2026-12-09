# 画面のルーティング

画面は URL ごとに TanStack Router（`@tanstack/react-router`）で切り替えます。どの URL にどの画面を置くかは、[仕様の URL の表](../spec/index.md)で決めています。

## ルートを足す

`src/routes/` に、URL ごとにファイルを置きます。dev サーバーを動かしている間は、Vite のプラグイン（`@tanstack/router-plugin`）がファイルの置き場所からルートの木を `src/routeTree.gen.ts` に作り直します。

| URL | ファイル |
|---|---|
| `/` | `src/routes/index.tsx` |
| `/register/<ID>` | `src/routes/register.$id.tsx` |
| すべての画面の外枠 | `src/routes/__root.tsx` |

パスの中の引数はファイル名で `$` を付けて書きます（`register.$id.tsx` の `$id`）。ファイル名の書き方は TanStack Router の資料の [File-Based Routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing) にあります。

ルートのファイルには画面のコンポーネントを置くだけにし、画面の中身は `src/features/<機能名>/` に書きます。

```tsx
// src/routes/register.$id.tsx
export const Route = createFileRoute('/register/$id')({
  component: function Register() {
    const { id } = Route.useParams()
    return <RegistrationScreen id={id} />
  },
})
```

## クエリを読む

クエリはルートの `validateSearch` に zod のスキーマを渡して検証し、`Route.useSearch()` で読みます。読んだ値には、スキーマから型が付きます。

```tsx
// src/routes/index.tsx
export const Route = createFileRoute('/')({
  validateSearch: z.object({ mark: z.string().optional() }),
  component: BrowseScreen,
})
```

## 別の画面に移る

`useNavigate()` か `<Link>` を使います。`to` と `search` には、`src/routes/` のルートの定義から型が付きます（`src/main.tsx` の `Register` の宣言による）。履歴を残さずに移るときは `replace: true` を付けます。

```tsx
const navigate = useNavigate()
void navigate({ to: '/', search: { mark: id }, replace: true })
```

## 生成されるファイル

`src/routeTree.gen.ts` は git で追跡します。型の検査（`tsc -b`）はプラグインを通さないので、このファイルがないと `src/main.tsx` の import が解決できません。ルートを足したり消したりしたら、dev サーバーが作り直したこのファイルもコミットします。手で書き換えません。

ESLint はこのファイルを読みません（`eslint.config.js` の `globalIgnores`）。Storybook はルートを使わないので、`.storybook/main.ts` でこのプラグインを外しています。
