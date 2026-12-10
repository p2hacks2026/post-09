# エラーの応答

## パスとエラー

API はすべて `/api/v1` の下に置きます。`wrangler.jsonc` の `assets.run_worker_first` で、`/api/` と `/mark/` で始まるリクエストは静的ファイルより先に Worker が受け取ります。それ以外のパスは静的ファイルを返し、該当するファイルがなければ `index.html` を返します。

`/mark/<ID>` は API ではなく、シールの NFC タグに書き込む URL です。`worker/index.ts` が API とは別の Hono（`worker/interfaces/handlers/mark-redirect.ts`）に振り分け、画面へのリダイレクト（302）だけを返します。失敗したときも、この節の problem document ではなく、エラーページ（`/errors/unavailable`）へのリダイレクトを返します。

エラーの応答は、RFC 9457 の problem document にそろえています。`Content-Type` は `application/problem+json` で、本文は次の形です。

```json
{ "type": "about:blank", "title": "Not Found", "status": 404, "detail": "No route matches the request" }
```

| プロパティ | 内容 |
|---|---|
| `type` | 常に `about:blank` |
| `title` | ステータスの理由句（`Not Found` など）。`worker/error/problem.ts` の表にないステータスは `Error` |
| `status` | 応答のステータス |
| `detail` | 何が起きたかの説明。入れないこともある |
| `errors` | 入力の検証に失敗した 422 のときだけ入る。項目ごとに `in`（`param`、`query`、`json` など）、`path`（項目の位置を `.` でつないだもの。例 `items.0.name`）、`message` を持つ |

テンプレートが返すエラーは次のとおりです。

| 場合 | ステータス | `detail` |
|---|---|---|
| `/api/v1` の下の、どのルートにも当たらないパス | 404 | `No route matches the request` |
| 入力が Zod の検証を通らない（`worker/interfaces/server.ts` の `defaultHook`） | 422 | `The request did not pass validation`。`errors` が入る |
| 別のオリジンからのフォームの送信（[api.md](api.md) の「セキュリティのヘッダーと CSRF」） | 403 | `Cross-origin form submission is not allowed` |
| 環境変数が `envSchema` を通らない | 500 | なし。検証の結果はログにだけ出す |
| ハンドラーの応答の本文が、ルートの定義の応答のスキーマを通らない | 500 | なし。検証の結果はログにだけ出す |
| そのほかの Hono の `HTTPException` | 例外のステータス | 例外の `message`。例外が持つ応答のヘッダー（`WWW-Authenticate` など）は引き継ぐ |
| ハンドラーやミドルウェアが投げた、そのほかの例外 | 500 | なし。例外はログにだけ出す |

ハンドラーからエラーを返すときは、`worker/error/problem.ts` の 2 つの関数を使います。

- `createRoute` の `responses` には、`problemResponse("説明")` を書きます
- ハンドラーでは、`problem(c, 404, "説明")` で応答を作ります。`responses` に書いていないステータスを渡すと、型エラーになります

422 は `worker/interfaces/server.ts` の `defaultHook` がまとめて返すので、ハンドラーには書きません。
