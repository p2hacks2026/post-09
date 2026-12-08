import { Data, Effect } from "effect";

/** D1 の呼び出しが例外を投げたことを表す失敗。`cause` に元の例外を持つ。 */
export class DatabaseError extends Data.TaggedError("DatabaseError")<{
  cause: unknown;
}> {}

/**
 * D1 を呼ぶ処理を Effect に変える。処理が例外を投げると `DatabaseError` で失敗する。
 *
 * @param fn - D1 を呼ぶ処理。引数を取らない関数にする
 * @returns 処理の結果で成功し、例外のときは `DatabaseError` で失敗する Effect
 */
export const tryDatabase = <A>(fn: () => Promise<A>): Effect.Effect<A, DatabaseError> =>
  Effect.tryPromise({
    // Effect は引数を宣言した関数に AbortSignal を渡すので、引数のない関数で包んで渡さない
    try: () => fn(),
    catch: (cause) => new DatabaseError({ cause }),
  });
