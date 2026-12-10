import { Effect } from "effect";
import type { Db } from "@worker/db/client";
import { MarkNotFoundError } from "@worker/mark/errors";
import { findMark } from "@worker/mark/service/marks";

export const getMark = (db: Db, id: string) => {
  return Effect.gen(function* () {
    const mark = yield* findMark(db, id);
    if (mark === null) {
      return yield* Effect.fail(new MarkNotFoundError({ id }));
    }
    return mark;
  });
};
