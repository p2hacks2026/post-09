import { Data, Effect } from "effect";
import type { Db } from "@worker/db/client";
import { findMark } from "@worker/mark/service/marks";

export class MarkNotFoundError extends Data.TaggedError("MarkNotFoundError")<{
  id: string;
}> {}

/**
 * 1 枚のシールを取得する。
 *
 * @param db - D1 の Drizzle のクライアント
 * @param id - シールの ID
 * @returns 登録されたシールで成功する Effect。未登録なら `MarkNotFoundError` で失敗する
 */
export const getMark = (db: Db, id: string) => {
  return Effect.gen(function* () {
    const mark = yield* findMark(db, id);
    if (mark === null) {
      return yield* Effect.fail(new MarkNotFoundError({ id }));
    }
    return mark;
  });
};
