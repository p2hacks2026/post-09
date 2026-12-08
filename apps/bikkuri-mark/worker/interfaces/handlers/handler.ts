import { z, type createRoute, type RouteHandler } from "@hono/zod-openapi";
import { Effect } from "effect";
import { problemResponse } from "@worker/error/problem";
import type { Bindings } from "@worker/interfaces/bindings";

// 入力の検証に失敗したときは、server.ts の defaultHook がハンドラーより先に 422 を返す。
// ルートの定義に書かなくても返るので、OpenAPI のドキュメントに載るようにここで足す。
const validationErrorResponse = problemResponse("リクエストの形式が不正です");

const hasInput = (route: ReturnType<typeof createRoute>) => {
  const request = route.request;
  return (
    request !== undefined &&
    (request.params !== undefined ||
      request.query !== undefined ||
      request.body !== undefined ||
      request.headers !== undefined ||
      request.cookies !== undefined)
  );
};

type ResponseConfig = { content?: Record<string, { schema?: unknown }> };

// 応答の本文を、ルートの定義にある同じステータスと Content-Type のスキーマで検証する。
// 型の検査は、D1 から読んだ値や型を断言した値が実際にスキーマに合うかまでは確かめないため。
// スキーマにないプロパティは取り除くので、D1 の列などが意図せず応答に出ない。
// 合わなければ ZodError を投げ、server.ts の handleError が 500 を返す。
const validateResponse = async (route: ReturnType<typeof createRoute>, res: globalThis.Response) => {
  const contentType = res.headers.get("content-type")?.split(";")[0]?.trim();
  const config = (route.responses as Record<string, ResponseConfig | undefined>)[String(res.status)];
  const schema = contentType === undefined ? undefined : config?.content?.[contentType]?.schema;
  if (!(schema instanceof z.ZodType)) return res;
  const body = schema.parse(await res.clone().json());
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  return new globalThis.Response(JSON.stringify(body), { status: res.status, headers });
};

/**
 * ルートの定義とハンドラーを組にして、`OpenAPIHono#openapi` に渡せる形で返す。
 * 入力を受け取るルートには、`422` の応答を足す。応答の本文は、ルートの定義のスキーマで検証する。
 *
 * @param route - `createRoute` で作ったルートの定義
 * @param handler - ルートのハンドラー
 * @returns `OpenAPIHono#openapi` に渡すルートの定義とハンドラーの組
 */
export function createHandler<R extends ReturnType<typeof createRoute>>(
  route: R,
  handler: RouteHandler<R, Bindings>,
) {
  const documented: R =
    hasInput(route) && !("422" in route.responses)
      ? { ...route, responses: { ...route.responses, 422: validationErrorResponse } }
      : route;
  const validated = (async (c, next) => {
    return await validateResponse(route, (await handler(c, next)) as globalThis.Response);
  }) as RouteHandler<R, Bindings>;
  return [documented, validated] as const;
}

type Route = ReturnType<typeof createRoute>;
type Context<R extends Route> = Parameters<RouteHandler<R, Bindings>>[0];
type Response<R extends Route> = Awaited<ReturnType<RouteHandler<R, Bindings>>>;
type TaggedError = { readonly _tag: string };

type OnError<R extends Route, I, E extends TaggedError> = {
  [K in E["_tag"]]: (error: Extract<E, { _tag: K }>, c: Context<R>, input: I) => Response<R>;
};

// 段階をすべて書き終えたことを表す型。コールバックが onError まで呼んだときにだけ作れる
declare const completed: unique symbol;
export type EffectHandlerDefinition<R extends Route> = {
  readonly [completed]: true;
  readonly handler: (c: Context<R>) => Promise<Response<R>>;
};

type AfterOnSuccess<R extends Route, I, E extends TaggedError> = [E] extends [never]
  ? EffectHandlerDefinition<R>
  : { onError(onError: OnError<R, I, E>): EffectHandlerDefinition<R> };

function steps<R extends Route>() {
  return {
    input<I>(input: (c: Context<R>) => I) {
      return {
        run<A, E extends TaggedError>(run: (input: I) => Effect.Effect<A, E>) {
          return {
            onSuccess(
              onSuccess: (output: A, c: Context<R>, input: I) => Response<R>,
            ): AfterOnSuccess<R, I, E> {
              const build = (handlers: Record<string, (error: E, c: Context<R>, input: I) => Response<R>>) => {
                const handler = async (c: Context<R>) => {
                  const value = input(c);
                  return await Effect.runPromise(
                    run(value).pipe(
                      Effect.match({
                        onSuccess: (output) => {
                          return onSuccess(output, c, value);
                        },
                        onFailure: (error) => {
                          // OnError の型が、失敗の _tag すべての関数を持つことを保証する
                          return handlers[error._tag]!(error, c, value);
                        },
                      }),
                    ),
                  ).catch((reason: unknown) => {
                    // Effect.die に渡した値などは Error とは限らない。
                    // Hono は Error 以外の例外を app.onError に渡さないので、Error に包む
                    throw reason instanceof Error ? reason : new Error("Effect が型にない理由で止まりました", { cause: reason });
                  });
                };
                return { handler } as EffectHandlerDefinition<R>;
              };
              // 失敗の型が never のときは onError を持たず、そのまま完成の値を返す
              const definition = build({});
              return Object.assign(definition, {
                onError(onError: OnError<R, I, E>) {
                  return build(onError as unknown as Record<string, (error: E, c: Context<R>, input: I) => Response<R>>);
                },
              }) as unknown as AfterOnSuccess<R, I, E>;
            },
          };
        },
      };
    },
  };
}

/**
 * ユースケースを呼ぶハンドラーを、input、run、onSuccess、onError の段階に分けて書き、
 * `createHandler` と同じ形のタプルにする。使い方は docs/develop/usecase-and-handler.md の「ハンドラー（`createEffectHandler`）」。
 *
 * @param route - `createRoute` で作ったルートの定義
 * @param define - 段階を書くコールバック。受け取った値の `input`、`run`、`onSuccess`、`onError` をつなげて返す
 * @returns `OpenAPIHono#openapi` に渡すルートの定義とハンドラーの組
 */
export function createEffectHandler<R extends Route>(
  route: R,
  define: (h: ReturnType<typeof steps<R>>) => EffectHandlerDefinition<R>,
) {
  const { handler } = define(steps<R>());
  return createHandler(route, handler as unknown as RouteHandler<R, Bindings>);
}
