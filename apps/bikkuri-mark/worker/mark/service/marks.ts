import { eq } from "drizzle-orm";
import type { Mark } from "@shared/entity/mark/mark";
import type { Db } from "@worker/db/client";
import { marks } from "@worker/db/schema";
import { tryDatabase } from "@worker/error/database";

type MarkRow = typeof marks.$inferSelect;

const toMark = (row: MarkRow): Mark => {
  return { id: row.id, floor: row.floor, position: [row.x, row.y], kind: row.kind, comment: row.comment };
};

/**
 * `marks` テーブルのすべての行を、シールとして読む。
 *
 * @param db - D1 の Drizzle のクライアント
 * @returns シールの配列で成功する Effect
 */
export const findAllMarks = (db: Db) => {
  return tryDatabase(async () => {
    const rows = await db.select().from(marks);
    return rows.map(toMark);
  });
};

/**
 * ID が一致する行を、シールとして読む。
 *
 * @param db - D1 の Drizzle のクライアント
 * @param id - シールの ID
 * @returns シールで成功する Effect。行がなければ null で成功する
 */
export const findMark = (db: Db, id: string) => {
  return tryDatabase(async () => {
    const rows = await db.select().from(marks).where(eq(marks.id, id));
    const row = rows[0];
    return row === undefined ? null : toMark(row);
  });
};

/**
 * シールを `marks` テーブルに 1 行として書く。同じ ID の行があれば何も書かない。
 *
 * @param db - D1 の Drizzle のクライアント
 * @param mark - 書くシール
 * @returns 書いたら true、同じ ID の行があって書かなかったら false で成功する Effect
 */
export const insertMark = (db: Db, mark: Mark) => {
  const [x, y] = mark.position;
  return tryDatabase(async () => {
    const rows = await db
      .insert(marks)
      .values({ id: mark.id, floor: mark.floor, x, y, kind: mark.kind, comment: mark.comment })
      .onConflictDoNothing()
      .returning({ id: marks.id });
    return rows.length > 0;
  });
};
