import { Effect } from "effect";
import { Hono } from "hono";
import { isValidMarkId } from "@shared/entity/mark/id";
import { createDb } from "@worker/db/client";
import type { Bindings } from "@worker/interfaces/bindings";
import { getMark } from "@worker/mark/get";

/**
 * シールの NFC タグに書き込んだ URL `/mark/<ID>` を受け、シールの状態に応じた画面へリダイレクトする（docs/spec/index.md の「URL」）。
 * 利用者のブラウザが直接開く URL なので、`/api/v1` の外に置き、エラーも problem document ではなくエラーページへのリダイレクトで返す
 */
export const markRedirect = new Hono<Bindings>().get("/mark/:id", async (c) => {
  const id = c.req.param("id");
  const encoded = encodeURIComponent(id);
  if (!isValidMarkId(id)) return c.redirect(`/register/${encoded}`, 302);
  return await Effect.runPromise(
    getMark(createDb(c.env.DB), id).pipe(
      Effect.match({
        onSuccess: () => c.redirect(`/?mark=${encoded}`, 302),
        onFailure: (error) => {
          if (error._tag === "MarkNotFoundError") return c.redirect(`/register/${encoded}`, 302);
          console.error(error.cause);
          return c.redirect("/errors/unavailable", 302);
        },
      }),
    ),
  );
});
