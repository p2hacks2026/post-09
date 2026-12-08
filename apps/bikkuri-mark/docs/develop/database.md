# D1 を使う

D1 は Drizzle（`drizzle-orm`）で読み書きします。`wrangler.jsonc` の `d1_databases` で、binding `DB` に結び付けてあります。ハンドラーでは `c.env.DB` で受け取ります。

| ファイル | 内容 |
|---|---|
| `worker/db/schema.ts` | テーブルの定義 |
| `worker/db/migrations/` | drizzle-kit が作るマイグレーションの SQL |
| `worker/db/client.ts` | D1 の binding から Drizzle のクライアントを作る `createDb` と、その型 `Db` |
| `drizzle.config.ts` | drizzle-kit の設定 |

## テーブルを足す

1. `worker/db/schema.ts` にテーブルを書きます

   ```ts
   import { sqliteTable, text } from "drizzle-orm/sqlite-core";

   export const articles = sqliteTable("articles", {
     id: text("id").primaryKey(),
     title: text("title").notNull(),
   });
   ```

2. `pnpm db:generate --name create_articles` で、`worker/db/migrations/` にマイグレーションの SQL を作ります
3. `pnpm db:migrate:local` で、手元の D1（`pnpm dev` が使うもの）に適用します

テスト（`pnpm test`）の D1 には、`worker/db/migrations/` のマイグレーションが自動で適用されます（`vitest.config.ts` と `worker/test/apply-migrations.ts`）。本番の D1 への適用は `docs/develop/deploy.md` にあります。

## D1 を読み書きする処理

D1 を呼ぶ処理は service に置き、`worker/error/database.ts` の `tryDatabase` で包みます。D1 が例外を投げると、`DatabaseError` で失敗します。こうすると、D1 を使うルートのハンドラーには、D1 の失敗の応答を書くことが型で求められます。どのステータスと本文で返すかは、ハンドラーの `onError` で決めます。

```ts
import { eq } from "drizzle-orm";
import type { Db } from "@worker/db/client";
import { articles } from "@worker/db/schema";
import { tryDatabase } from "@worker/error/database";

export const findArticle = (db: Db, id: string) => {
  return tryDatabase(async () => {
    const rows = await db.select().from(articles).where(eq(articles.id, id));
    return rows[0] ?? null;
  });
};
```

ハンドラーでは、`createDb(c.env.DB)` で作ったクライアントをユースケースに渡します。

```ts
.input((c) => {
  const { id } = c.req.valid("param");
  return { db: createDb(c.env.DB), id };
})
```

D1 を使わずに判断する関数は、domain に置きます。ユースケースは、service の関数（上の `findArticle`）で読み、domain の関数で決め、service の関数で書く順に組み立てます。

D1 を読み書きするテストは、`cloudflare:workers` の `env.DB` を `createDb` に渡して書きます。D1 のデータはテストのファイルごとに分かれますが、同じファイルの中ではテストをまたいで残ります。同じファイルのテストどうしでは、違う ID を使います。
