import { Data, Effect } from "effect";
import type { Mark } from "@shared/entity/mark/mark";
import type { Db } from "@worker/db/client";
import { insertMark } from "@worker/mark/service/marks";

export class MarkAlreadyRegisteredError extends Data.TaggedError("MarkAlreadyRegisteredError")<{
  id: string;
}> {}

/**
 * シールを登録する。
 *
 * @param db - D1 の Drizzle のクライアント
 * @param mark - 登録するシール
 * @returns 登録したシールで成功する Effect。同じ ID のシールが登録済みなら `MarkAlreadyRegisteredError` で失敗し、保存済みの内容は変えない
 */
export const registerMark = (db: Db, mark: Mark) => {
  return Effect.gen(function* () {
    const inserted = yield* insertMark(db, mark);
    if (!inserted) {
      return yield* Effect.fail(new MarkAlreadyRegisteredError({ id: mark.id }));
    }
    return mark;
  });
};
