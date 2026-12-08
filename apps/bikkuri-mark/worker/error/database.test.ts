import { Effect, Result } from "effect";
import { describe, expect, it, vi } from "vitest";
import { DatabaseError, tryDatabase } from "@worker/error/database";

describe("tryDatabase", () => {
  it("Promise が解決したら、その値を成功の値にする", async () => {
    const result = await Effect.runPromise(
      Effect.result(tryDatabase(async () => "row")),
    );
    expect(Result.isSuccess(result)).toBe(true);
    expect(Result.isSuccess(result) && result.success).toBe("row");
  });

  it("Promise が reject したら、その例外を cause に持つ DatabaseError で失敗する", async () => {
    const cause = new Error("D1_ERROR: no such table: items");
    const result = await Effect.runPromise(
      Effect.result(
        tryDatabase(async () => {
          throw cause;
        }),
      ),
    );
    expect(Result.isFailure(result)).toBe(true);
    if (!Result.isFailure(result)) return;
    expect(result.failure).toBeInstanceOf(DatabaseError);
    expect(result.failure._tag).toBe("DatabaseError");
    expect(result.failure.cause).toBe(cause);
  });

  it("fn が同期的に例外を投げたら、その例外を cause に持つ DatabaseError で失敗する", async () => {
    const cause = new Error("D1_ERROR: syntax error");
    const result = await Effect.runPromise(
      Effect.result(
        tryDatabase((): Promise<string> => {
          throw cause;
        }),
      ),
    );
    expect(Result.isFailure(result)).toBe(true);
    if (!Result.isFailure(result)) return;
    expect(result.failure).toBeInstanceOf(DatabaseError);
    expect(result.failure.cause).toBe(cause);
  });

  it("Effect を実行するたびに fn を呼ぶ", async () => {
    const fn = vi.fn(async () => "row");
    const effect = tryDatabase(fn);
    await Effect.runPromise(effect);
    await Effect.runPromise(effect);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
