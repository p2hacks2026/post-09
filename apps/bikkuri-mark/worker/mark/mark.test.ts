import { env } from "cloudflare:workers";
import { Effect, Result } from "effect";
import { describe, expect, it } from "vitest";
import type { Mark } from "@shared/entity/mark/mark";
import { createDb } from "@worker/db/client";
import { DatabaseError } from "@worker/error/database";
import { getMark } from "@worker/mark/get";
import { listMarks } from "@worker/mark/list";
import { MarkAlreadyRegisteredError, MarkNotFoundError } from "@worker/mark/errors";
import { registerMark } from "@worker/mark/register";

// 同じファイルのテストでは D1 のデータが残るので、テストごとに違う ID を使う
// 成功したときは undefined を返す
const failureOf = async <A, E>(effect: Effect.Effect<A, E>) => {
  const result = await Effect.runPromise(Effect.result(effect));
  return Result.isFailure(result) ? result.failure : undefined;
};

const markOf = (id: string): Mark => {
  return { id, floor: "3", position: [0.0001, 0.0002], kind: "kaiketsu", comment: "段差があります" };
};

describe("シールの登録と取得", () => {
  it("登録したシールを取得すると、登録した内容が返る", async () => {
    const db = createDb(env.DB);
    const mark = markOf("22222222222a");
    await Effect.runPromise(registerMark(db, mark));
    expect(await Effect.runPromise(getMark(db, mark.id))).toEqual(mark);
  });

  it("未登録の ID を取得すると、MarkNotFoundError で失敗する", async () => {
    const db = createDb(env.DB);
    expect(await failureOf(getMark(db, "22222222222b"))).toEqual(new MarkNotFoundError({ id: "22222222222b" }));
  });

  it("登録済みの ID を登録すると、MarkAlreadyRegisteredError で失敗し、最初に登録した内容が残る", async () => {
    const db = createDb(env.DB);
    const first = markOf("22222222222c");
    await Effect.runPromise(registerMark(db, first));
    const second: Mark = { ...first, floor: "R", position: [0.0003, 0.0004], kind: "abunai", comment: "別の内容" };
    expect(await failureOf(registerMark(db, second))).toEqual(new MarkAlreadyRegisteredError({ id: first.id }));
    expect(await Effect.runPromise(getMark(db, first.id))).toEqual(first);
  });

  it("一覧に、登録したシールが入る", async () => {
    const db = createDb(env.DB);
    const mark = markOf("22222222222d");
    await Effect.runPromise(registerMark(db, mark));
    expect(await Effect.runPromise(listMarks(db))).toContainEqual(mark);
  });
});

describe("D1 の失敗", () => {
  // どのメソッドを呼んでも例外を投げる D1
  const failingD1 = new Proxy({} as D1Database, {
    get: () => () => {
      throw new Error("D1 failed");
    },
  });

  it("D1 が例外を投げると、一覧の取得、1 件の取得、登録が DatabaseError で失敗する", async () => {
    const db = createDb(failingD1);
    for (const effect of [listMarks(db), getMark(db, "22222222222e"), registerMark(db, markOf("22222222222e"))]) {
      expect(await failureOf<unknown, unknown>(effect)).toBeInstanceOf(DatabaseError);
    }
  });
});
