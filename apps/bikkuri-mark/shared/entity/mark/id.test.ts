import { describe, expect, it } from "vitest";
import { isValidMarkId } from "./id";

describe("isValidMarkId", () => {
  it("使える文字だけでできた 12 字の ID を受け付ける", () => {
    expect(isValidMarkId("29ahjkmnpz29")).toBe(true);
    expect(isValidMarkId("bcdefgqrstuv")).toBe(true);
    expect(isValidMarkId("wxy345678wxy")).toBe(true);
  });

  it("12 字でない ID を受け付けない", () => {
    expect(isValidMarkId("29ahjkmnpz2")).toBe(false);
    expect(isValidMarkId("29ahjkmnpz29a")).toBe(false);
  });

  it("使える文字のほかの文字を含む ID を受け付けない", () => {
    for (const c of ["0", "1", "i", "l", "o", "A", "Z", "-", "_"]) {
      expect(isValidMarkId(`29ahjkmnpz2${c}`), c).toBe(false);
    }
  });
});
