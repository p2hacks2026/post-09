import { Effect } from "effect";
import type { Mark } from "@shared/entity/mark/mark";
import type { Db } from "@worker/db/client";
import { MarkAlreadyRegisteredError } from "@worker/mark/errors";
import { insertMark } from "@worker/mark/service/marks";

export const registerMark = (db: Db, mark: Mark) => {
  return Effect.gen(function* () {
    const inserted = yield* insertMark(db, mark);
    if (!inserted) {
      return yield* Effect.fail(new MarkAlreadyRegisteredError({ id: mark.id }));
    }
    return mark;
  });
};
