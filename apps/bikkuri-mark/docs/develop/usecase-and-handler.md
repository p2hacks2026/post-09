# ユースケースの結果と失敗（Effect）

ユースケースは、結果を Effect（`effect` パッケージの `Effect.Effect<A, E>`）で返します。`A` は成功したときの値、`E` は起こりうる失敗の型です。例外は投げません。

失敗は、`Data.TaggedError` で名前（`_tag`）を付けたエラーで表します。HTTP のステータスは持たせません。同じ失敗をどのステータスで返すかは、ルートごとにハンドラーで決めます。

```ts
import { Data, Effect } from "effect";

export class ArticleNotFoundError extends Data.TaggedError("ArticleNotFoundError")<{
  id: string;
}> {}

export const getArticle = (db: Db, id: string) => {
  return Effect.gen(function* () {
    const article = yield* findArticle(db, id);
    if (article === null) {
      return yield* Effect.fail(new ArticleNotFoundError({ id }));
    }
    return article;
  });
};
```

失敗の型は、呼んだ処理の失敗の型をまとめたものになります。上の `getArticle` の失敗の型は、`findArticle` の失敗（`DatabaseError`）と `ArticleNotFoundError` を合わせたものです。

`findArticle` のように D1 を呼ぶ処理の書き方は、[database.md](database.md) にあります。

D1 などの依存は、ハンドラーで `c.env` から取り出し、ユースケースへ引数で渡します。

## ハンドラー（`createEffectHandler`）

ユースケースを呼ぶハンドラーは、`worker/interfaces/handlers/handler.ts` の `createEffectHandler` で、次の段階に分けて書きます。Effect の実行と、失敗の `_tag` による振り分けは、`createEffectHandler` が受け持ちます。

| 段階 | 書くこと |
|---|---|
| `input` | リクエストから、ユースケースに渡す値を作る |
| `run` | ユースケースを呼び、その Effect を返す |
| `onSuccess` | 成功の値から応答を作る |
| `onError` | 失敗の `_tag` ごとに、応答を作る関数を書く |

```ts
createEffectHandler(route, (h) => {
  return h
    .input((c) => {
      const { id } = c.req.valid("param");
      return { db: c.env.DB, id };
    })
    .run((input) => {
      return getArticle(input.db, input.id);
    })
    .onSuccess((article, c) => {
      return c.json(article, 200);
    })
    .onError({
      ArticleNotFoundError: (_error, c) => {
        return problem(c, 404, "Article not found");
      },
      DatabaseError: (error, c) => {
        console.error(error.cause);
        return problem(c, 500);
      },
    });
});
```

段階は、`input`、`run`、`onSuccess`、`onError` の順に、コールバックの中でつなげて書きます。各段階の関数の引数（`c`、`input` の戻り値、成功の値、失敗の値）の型は、書かなくても決まります。`onSuccess` と `onError` の関数は、3 つ目の引数で `input` の戻り値を受け取れます。

次の誤りは、`pnpm typecheck` で型エラーになります。

- `onError` に、ユースケースの失敗の `_tag` のどれかを書いていない。ユースケースが返さない `_tag` を書いた
- `createRoute` の `responses` にないステータスや、スキーマに合わない本文を返す
- `onError` を書かずにコールバックを終えた

ユースケースが失敗しない（失敗の型が `never`）ときは、`onError` を書かず、`onSuccess` で終えます（`worker/interfaces/handlers/platform.ts`）。

Effect が型にない理由で止まったときや、段階の関数が例外を投げたときは、`app.onError` が 500 を返します。

Effect が止まった理由の値が `Error` でないとき（`Effect.die("...")` など）は、その値を `cause` に持つ `Error` に包んでから `app.onError` に渡します。Hono は `Error` でない例外を `app.onError` に渡さないためです。
