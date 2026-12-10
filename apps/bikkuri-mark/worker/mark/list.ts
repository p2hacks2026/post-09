import type { Db } from "@worker/db/client";
import { findAllMarks } from "@worker/mark/service/marks";

export const listMarks = (db: Db) => {
  return findAllMarks(db);
};
