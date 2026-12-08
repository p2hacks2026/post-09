import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

describe("GET /api/v1/platform", () => {
  it("200 と { name: \"Cloudflare\" } を返す", async () => {
    const res = await exports.default.fetch("http://localhost/api/v1/platform");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ name: "Cloudflare" });
  });
});
