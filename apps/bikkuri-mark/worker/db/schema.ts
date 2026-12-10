// D1 のテーブルを Drizzle で定義する。書き方は docs/develop/database.md
import { real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { floorIds, markKinds } from "@shared/entity/mark/mark";

export const marks = sqliteTable("marks", {
  id: text("id").primaryKey(),
  floor: text("floor", { enum: floorIds }).notNull(),
  x: real("x").notNull(),
  y: real("y").notNull(),
  kind: text("kind", { enum: markKinds }).notNull(),
  comment: text("comment").notNull(),
});
