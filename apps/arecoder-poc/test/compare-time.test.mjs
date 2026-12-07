import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTime, formatChunkTime } from "../public/compare/time.mjs";

test("formatTime は秒を + と小数 3 桁で書く", () => {
  assert.equal(formatTime(12.345), "+12.345");
  assert.equal(formatTime(0), "+0.000");
});

test("formatTime は小数が足りないとき 0 で埋める", () => {
  assert.equal(formatTime(12.3), "+12.300");
});

test("formatChunkTime は開始と終了を 〜 でつなぐ", () => {
  assert.equal(formatChunkTime([12.34, 15.8]), "+12.340〜+15.800");
});

test("formatChunkTime は終了が null のとき開始だけを書く", () => {
  assert.equal(formatChunkTime([12.34, null]), "+12.340");
});
