import { describe, expect, it } from "vitest";
import { markIdParam, markPayload } from "./mark";

const invalidId = "29ahjkmnpz2A";

describe("markIdParam", () => {
  it("形式に合わない ID を受け付けない", () => {
    expect(markIdParam.safeParse({ id: invalidId }).success).toBe(false);
  });
});

describe("markPayload", () => {
  it("形式に合わない ID を受け付けない", () => {
    const mark = { id: invalidId, floor: "1", position: [0.0001, 0.0002], kind: "abunai", comment: "段差があります" };
    expect(markPayload.safeParse(mark).success).toBe(false);
  });
});
