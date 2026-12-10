import { eq } from "drizzle-orm";
import type { Mark } from "@shared/entity/mark/mark";
import type { Db } from "@worker/db/client";
import { marks } from "@worker/db/schema";
import { tryDatabase } from "@worker/error/database";

type MarkRow = typeof marks.$inferSelect;

const toMark = (row: MarkRow): Mark => {
  return { id: row.id, floor: row.floor, position: [row.x, row.y], kind: row.kind, comment: row.comment };
};

export const findAllMarks = (db: Db) => {
  return tryDatabase(async () => {
    const rows = await db.select().from(marks);
    return rows.map(toMark);
  });
};

export const findMark = (db: Db, id: string) => {
  return tryDatabase(async () => {
    const rows = await db.select().from(marks).where(eq(marks.id, id));
    const row = rows[0];
    return row === undefined ? null : toMark(row);
  });
};

/** 同じ ID の行があれば何も書かず、false で成功する */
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
