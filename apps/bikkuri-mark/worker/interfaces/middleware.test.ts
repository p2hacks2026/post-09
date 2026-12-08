import { env } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import app from "@worker/interfaces/server";

describe("環境変数の検証", () => {
  it("wrangler.jsonc の vars のままなら、API に進む", async () => {
    const res = await app.request("/api/v1/status", undefined, env);
    expect(res.status).toBe(200);
  });

  it("MODE が dev でも prod でもなければ、検証の結果を出さない 500 を返し、ログに出す", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await app.request("/api/v1/status", undefined, { ...env, MODE: "staging" });
    expect(res.status).toBe(500);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      title: "Internal Server Error",
      status: 500,
    });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("セキュリティのヘッダー", () => {
  it("API の応答に付ける", async () => {
    const res = await app.request("/api/v1/status", undefined, env);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
  });
});

// ルートを名指ししないよう、どのルートにも当たらないパスに送る。CSRF の検査はルートより先に行われる
describe("別のオリジンからのフォームの送信", () => {
  const post = (origin: string) =>
    app.request(
      "/api/v1/nothing",
      {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/x-www-form-urlencoded" },
        body: "a=1",
      },
      env,
    );

  it("403 の problem document を返す", async () => {
    const res = await post("https://evil.example");
    expect(res.status).toBe(403);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      title: "Forbidden",
      status: 403,
      detail: "Cross-origin form submission is not allowed",
    });
  });

  it("同じオリジンからなら止めない", async () => {
    const res = await post("http://localhost");
    expect(res.status).toBe(404);
  });
});
