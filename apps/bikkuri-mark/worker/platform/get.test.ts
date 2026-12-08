import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import { getPlatform } from "@worker/platform/get";

describe("getPlatform", () => {
  it("Cloudflare を返す", () => {
    expect(Effect.runSync(getPlatform())).toEqual({ name: "Cloudflare" });
  });
});
