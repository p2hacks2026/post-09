import assert from "node:assert/strict";
import { test } from "node:test";
import { findRisks } from "./check-migrations.ts";

test("DROP を含む行を検出する", () => {
  const sql = "CREATE TABLE `a` (`id` integer);\n--> statement-breakpoint\nALTER TABLE `users` DROP COLUMN `nickname`;";
  assert.deepEqual(findRisks(sql), [{ rule: "drop", line: 3, text: "ALTER TABLE `users` DROP COLUMN `nickname`;" }]);
});

test("RENAME を含む行を検出する", () => {
  const sql = "ALTER TABLE `users` RENAME COLUMN `name` TO `nickname`;";
  assert.deepEqual(findRisks(sql), [{ rule: "rename", line: 1, text: sql }]);
});

test("__new_ で始まる表を作る行を検出する", () => {
  const sql = "CREATE TABLE `__new_users` (`id` integer PRIMARY KEY);";
  assert.deepEqual(findRisks(sql), [{ rule: "recreate", line: 1, text: sql }]);
});

test("UPDATE と DELETE で始まる行を検出する", () => {
  const sql = "UPDATE `users` SET `name` = '';\n--> statement-breakpoint\nDELETE FROM `users`;";
  assert.deepEqual(findRisks(sql), [
    { rule: "update-delete", line: 1, text: "UPDATE `users` SET `name` = '';" },
    { rule: "update-delete", line: 3, text: "DELETE FROM `users`;" },
  ]);
});

test("外部キーの ON DELETE と ON UPDATE は検出しない", () => {
  const sql = "\t`user_id` integer REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,";
  assert.deepEqual(findRisks(sql), []);
});

test("NOT NULL で DEFAULT のない ADD COLUMN を検出する", () => {
  const sql = "ALTER TABLE `users` ADD `age` integer NOT NULL;\n--> statement-breakpoint\nALTER TABLE `users` ADD `score` integer DEFAULT 0 NOT NULL;";
  assert.deepEqual(findRisks(sql), [
    { rule: "not-null-without-default", line: 1, text: "ALTER TABLE `users` ADD `age` integer NOT NULL;" },
  ]);
});
