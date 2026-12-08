# API の開発

API は `worker/` にあり、Hono で書いています。ルートごとに、パス、入力、応答を Zod のスキーマで定義します（`@hono/zod-openapi` の `createRoute`）。この定義から、次の 3 つが作られます。

- 入力の検証
- OpenAPI のドキュメント（`/api/v1/docs/spec.json`。閲覧画面は `/api/v1/docs`）
- 画面から Hono RPC で呼ぶときの型

## ほかの資料

| 資料 | 内容 |
|---|---|
| [usecase-and-handler.md](usecase-and-handler.md) | ユースケースの結果と失敗を Effect で表す書き方と、ハンドラー（`createEffectHandler`）の書き方 |
| [database.md](database.md) | D1 のテーブルの足し方と、読み書きする処理の書き方 |
| [error-responses.md](error-responses.md) | エラーの応答（problem document）の形と、場合ごとのステータス |
| [lint-rules.md](lint-rules.md) | `pnpm lint` が確かめること |
| [testing.md](testing.md) | どの層にどのテストを書くかと、テストの書き方 |

## 層の分け方

HTTP の扱い、処理の流れ、入出力、判断、画面とも共有する型を、別のフォルダに置きます。

| 層 | 置き場 | 置くもの | 使ってよい層 |
|---|---|---|---|
| entity | `shared/entity/<対象>/` | 扱う対象の型（データの形）だけ。処理は書かない。画面と Worker の両方から使う | なし |
| domain | `worker/<機能名>/domain/` | 判断。値を受け取って値を返す関数で、D1 などの入出力をしない | ほかの domain、entity |
| service | `worker/<機能名>/service/` | 入出力。D1 の読み書きや外部への通信を、Effect で返す | entity |
| ユースケース | `worker/<機能名>/` の直下 | 処理の流れ。service で読み、domain で判断し、service で書く順に組み立て、結果を Effect で返す。HTTP を知らない | service、domain、entity |
| interfaces | `worker/interfaces/` | HTTP との境界。ルートの定義、入力と出力のスキーマ、ユースケースの結果から応答への変換 | ユースケース、entity |

依存は interfaces → ユースケース → service と domain → entity の向きだけにします。domain は入出力をしないので、D1 もモックもなしに値を渡してテストできます。ユースケースは Hono も HTTP のリクエストも知らないので、単体で呼んでテストできます。

`pnpm lint` は、この向きに反する import をエラーにします（`eslint.config.js`）。対象は次の import です。

- entity から Worker と画面へ
- interfaces から service と domain へ
- ユースケースから、ほかのユースケース、interfaces、Hono へ
- service から、ユースケース、ほかの service、domain へ
- domain から、ほかの domain を除く Worker のコード（`worker/db/` を含む）と `drizzle-orm` へ
- Worker から画面へ
- 画面から Worker へ（`import type` を除く）

`worker/error/` と `worker/db/` は、ユースケース、service、interfaces が使う共通の部品なので、ユースケースとして扱いません。フォルダをまたぐ `../` の import もエラーにするので、下のエイリアスで書きます。

サンプルの `GET /api/v1/platform` では、各層が次を受け持ちます。

| 層 | ファイル | 受け持つこと |
|---|---|---|
| entity | `shared/entity/platform/platform.ts` | プラットフォームの型 `Platform` |
| ユースケース | `worker/platform/get.ts` | プラットフォームの名前 `Cloudflare` を Effect で返す |
| interfaces | `worker/interfaces/payloads/platform.ts` | 応答の Zod スキーマ |
| interfaces | `worker/interfaces/handlers/platform.ts` | ルートの定義と、ユースケースの結果を応答にすること |

## ファイルの構成

| ファイル | 内容 |
|---|---|
| `worker/index.ts` | Worker の入口。`worker/interfaces/server.ts` の app を export する |
| `worker/interfaces/server.ts` | app の組み立て。ベースのパス、ミドルウェア、エラーの応答、ドキュメント、ルートの登録 |
| `worker/interfaces/middleware.ts` | リクエストのログ（`logger`）と、環境変数の検証（`envValidation`） |
| `worker/interfaces/handlers/<機能名>.ts` | 機能ごとのルートの定義とハンドラー |
| `worker/interfaces/handlers/handler.ts` | ルートの定義とハンドラーを組にする関数 `createHandler` と、ユースケースを呼ぶハンドラーを段階に分けて書く関数 `createEffectHandler` |
| `worker/interfaces/payloads/<機能名>.ts` | 機能ごとの入力と出力の Zod スキーマ |
| `worker/interfaces/bindings.ts` | 環境変数の Zod スキーマ `envSchema` と、そこから作る `Bindings` の型 |
| `worker/error/problem.ts` | エラーの応答（problem document）のスキーマと、応答を作る関数 |
| `worker/error/database.ts` | D1 の失敗を表す `DatabaseError` と、D1 を呼ぶ処理を包む `tryDatabase` |
| `worker/db/` | D1 のテーブルの定義、マイグレーション、Drizzle のクライアント（[database.md](database.md)） |
| `worker/<機能名>/*.ts` | ユースケースの処理 |
| `worker/<機能名>/service/*.ts` | 入出力の処理（service） |
| `worker/<機能名>/domain/*.ts` | 判断の処理（domain） |
| `shared/entity/<対象>/*.ts` | entity |
| `src/api/client.ts` | 画面から API を呼ぶ RPC クライアント |

テストは確かめる対象のファイルの隣に `*.test.ts` として置きます。全ルートの OpenAPI の定義を調べるテストは `worker/interfaces/openapi.test.ts` にあります。

import は次のエイリアスで書きます（`tsconfig.base.json` の `paths`。Vite と Vitest は `resolve.tsconfigPaths` で同じ設定を読みます）。

| エイリアス | 指す先 |
|---|---|
| `@app/*` | `src/*` |
| `@shared/*` | `shared/*` |
| `@worker/*` | `worker/*` |

## ルートを足す

1. 扱う対象の型が要るなら、`shared/entity/<対象>/` に置きます
2. ユースケースの処理を `worker/<機能名>/` に書き、Effect を返します。D1 などの入出力は `worker/<機能名>/service/` に、判断は `worker/<機能名>/domain/` に分けます
3. 入力と出力の Zod スキーマを `worker/interfaces/payloads/<機能名>.ts` に書きます。巨大な文字列を送られて Workers の CPU とメモリを使い切らないよう、入力の文字列には `.max()` で上限を付けます。値の決まった文字列（`z.enum()` など）と、長さの決まった形式（`z.uuid()`、`z.iso.date()`）には要りません。付け忘れると、`worker/interfaces/openapi.test.ts` のテストが失敗します
4. `worker/interfaces/handlers/<機能名>.ts` で、`createRoute` の定義と、ハンドラーの段階を `createEffectHandler` に渡します（[usecase-and-handler.md](usecase-and-handler.md)）。ハンドラーは入力を受け取ってユースケースを呼び、結果を応答にするだけにします。入力を受け取るときは、`createRoute` の `request` に payloads のスキーマを書き、ハンドラーで `c.req.valid("query")` などで読みます。`worker/interfaces/handlers/platform.ts` がユースケースを呼ぶ例、`worker/interfaces/handlers/system.ts` がユースケースを持たない例です
5. `worker/interfaces/server.ts` で、`base.openapi(...)` のチェーンに `.openapi(...作ったハンドラー)` を足します

`createHandler` と `createEffectHandler` は、入力（`request` の `params`、`query`、`body`、`headers`、`cookies`）を受け取るルートに、422 の応答をドキュメント用に足します。

型の検査は、D1 から読んだ値や型を断言した値が実際にスキーマに合うかまでは確かめません。そのため `createHandler` と `createEffectHandler` は、ハンドラーが返した応答の本文を、実行するときにルートの定義の同じステータスと Content-Type のスキーマで検証します。スキーマにないプロパティは応答から取り除くので、D1 の列などが意図せず応答に出ません。スキーマを通らない応答は 500 になります。

チェーンの外で `base.openapi(...)` を別の文として呼ぶと、ルートは動きますが、そのルートは `AppType` に入りません。画面から RPC で呼べなくなるので、ルートは必ずチェーンに足します。

## 画面から呼ぶ（Hono RPC）

`worker/interfaces/server.ts` は、ルートを足したチェーンの型を `AppType` として export しています。画面は `src/api/client.ts` の `apiClient` で API を呼びます。

```ts
import { apiClient } from './api/client'

const res = await apiClient.api.v1.platform.$get()
if (res.ok) {
  const { name } = await res.json()
}
```

パス、入力、応答の型は `createRoute` の定義から決まります。定義と食い違う呼び方は `pnpm typecheck` でエラーになります。

`src/api/client.ts` は `AppType` を `import type` で読んでいます。値として import すると、Worker の実装が画面のバンドルに入ります。

## セキュリティのヘッダーと CSRF

`worker/interfaces/server.ts` は、すべての API の応答に、Hono の `secureHeaders` の既定のヘッダー（`X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN` など）を付けます。

`csrf` は、GET、HEAD、OPTIONS 以外で、本文がフォームの形式（`application/x-www-form-urlencoded`、`multipart/form-data`、`text/plain`）のリクエストを検査します。`Content-Type` のないリクエストも `text/plain` として扱います。`Sec-Fetch-Site` か `Origin` のヘッダーで同じオリジンから送られたと確かめられなければ、403 を返します。本文が JSON のリクエストは検査しません。

テストからこの種類のリクエストを送るときは、`Origin` に `http://localhost` を付けます。

## サンプルを消す

サンプルの `GET /api/v1/platform` はこのテンプレートを使うときに消す前提のものです。消すときは、次のファイルを消し、`worker/interfaces/server.ts` のチェーンから `.openapi(...platformHandlers.getPlatformHandler)` と、その import を外します。

- `shared/entity/platform/`
- `worker/platform/`
- `worker/interfaces/payloads/platform.ts`
- `worker/interfaces/handlers/platform.ts`
- `worker/interfaces/handlers/platform.test.ts`

画面の `src/App.tsx` のボタンもこの API を呼んでいるので、合わせて直します。

## 環境変数

環境変数は `wrangler.jsonc` の `vars` に書き、`worker/interfaces/bindings.ts` の `envSchema` で検証します。`envValidation` はリクエストのたびに検証し、通らなければ API に進まずに 500 を返します。ハンドラーの `c.env` の型は `envSchema` から作られます。

今ある環境変数は `MODE` だけです。`wrangler.jsonc` では `prod` にしています。手元で `dev` にするときは、`.dev.vars` に `MODE=dev` と書きます（`.dev.vars` は git で追跡しません）。

環境変数を足すときは、次の 3 か所をそろえます。

1. `wrangler.jsonc` の `vars`（秘密の値は `vars` に書かず、`wrangler secret put` で登録して `.dev.vars` に書きます）
2. `worker/interfaces/bindings.ts` の `envSchema`
3. `pnpm cf-typegen` で `worker-configuration.d.ts` を作り直す
