import { describe, expect, it } from "vitest";
import { isValidComment } from "./comment";

describe("isValidComment", () => {
  it("140 字のコメントを受け付ける", () => {
    expect(isValidComment("あ".repeat(140))).toBe(true);
  });

  it("141 字のコメントを受け付けない", () => {
    expect(isValidComment("あ".repeat(141))).toBe(false);
  });

  it("空のコメントを受け付けない", () => {
    expect(isValidComment("")).toBe(false);
  });

  it("肌の色を付けた絵文字を 1 字と数える", () => {
    expect(isValidComment("👍🏽".repeat(140))).toBe(true);
  });
});
