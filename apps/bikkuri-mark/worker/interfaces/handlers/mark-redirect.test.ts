import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDb } from "@worker/db/client";
import { marks } from "@worker/db/schema";

// 同じファイルのテストでは D1 のデータが残るので、テストごとに違う ID を使う
const open = (id: string) => exports.default.fetch(`http://localhost/mark/${id}`, { redirect: "manual" });

describe("GET /mark/<ID>", () => {
  it("未登録のシールなら、登録画面へ 302 でリダイレクトする", async () => {
    const res = await open("33333333333a");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/register/33333333333a");
  });

  it("登録済みのシールなら、そのシールを開いた閲覧画面へ 302 でリダイレクトする", async () => {
    await createDb(env.DB)
      .insert(marks)
      .values({ id: "33333333333b", floor: "1", x: 0.0001, y: 0.0001, kind: "abunai", comment: "段差があります" });
    const res = await open("33333333333b");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/?mark=33333333333b");
  });

  it("ID が形式に合わなければ、状態を確かめずに、ID を URL エンコードして登録画面へリダイレクトする", async () => {
    const res = await open("not%20an%20id");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/register/not%20an%20id");
  });
});
