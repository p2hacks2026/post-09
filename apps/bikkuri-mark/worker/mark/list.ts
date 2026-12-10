import type { Db } from "@worker/db/client";
import { findAllMarks } from "@worker/mark/service/marks";

/**
 * 登録されたすべてのシールを取得する。
 *
 * @param db - D1 の Drizzle のクライアント
 * @returns 登録されたシールの配列で成功する Effect。登録がなければ空の配列
 */
export const listMarks = (db: Db) => {
  return findAllMarks(db);
};
