import { OpenAPIHono, type Hook } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import type { ErrorHandler } from "hono";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { problem, problemTitle } from "@worker/error/problem";
import type { Bindings } from "@worker/interfaces/bindings";
import { envValidation, logger } from "@worker/interfaces/middleware";
import markHandlers from "@worker/interfaces/handlers/mark";
import platformHandlers from "@worker/interfaces/handlers/platform";
import systemHandlers from "@worker/interfaces/handlers/system";

/**
 * 入力の検証に失敗したとき、422 の problem document を返す。`OpenAPIHono` の `defaultHook` に渡す。
 *
 * @param result - Zod の検証の結果
 * @param c - Hono の Context
 * @returns 失敗したときは 422 の応答。成功したときは何も返さず、ハンドラーに進む
 */
export const defaultHook: Hook<unknown, Bindings, string, unknown> = (result, c) => {
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      in: result.target,
      path: issue.path.join("."),
      message: issue.message,
    }));
    return c.json(
      {
        type: "about:blank" as const,
        title: problemTitle(422),
        status: 422 as const,
        detail: "The request did not pass validation",
        errors,
      },
      422,
      { "Content-Type": "application/problem+json" },
    );
  }
};

/**
 * ハンドラーやミドルウェアが投げた例外を problem document の応答にする。`app.onError` に渡す。
 *
 * @param err - 投げられた例外
 * @param c - Hono の Context
 * @returns `HTTPException` はそのステータスの応答、そのほかの例外は 500 の応答
 */
export const handleError: ErrorHandler = (err, c) => {
  // csrf は拒否するとき、本文が文字列の HTTPException を投げる
  if (err instanceof HTTPException && err.status === 403) {
    return problem(c, 403, "Cross-origin form submission is not allowed");
  }
  if (err instanceof HTTPException) {
    err.res?.headers.forEach((value, name) => {
      if (name !== "content-type" && name !== "content-length") {
        c.header(name, value);
      }
    });
    return problem(c, err.status as ContentfulStatusCode, err.message || undefined);
  }
  console.error(err);
  return problem(c, 500);
};

const base = new OpenAPIHono<Bindings>({ defaultHook }).basePath("/api/v1");

base.use(logger());
base.use(secureHeaders());
base.use(csrf());
base.use(envValidation);

base.notFound((c) => problem(c, 404, "No route matches the request"));
base.onError(handleError);

base
  .doc31("/docs/spec.json", (c) => ({
    openapi: "3.1.0",
    info: {
      title: "bikkuri-mark API",
      version: "1.0.0",
      description: "bikkuri-mark のバックエンド API",
    },
    servers: [
      { url: new URL(c.req.url).origin, description: "現在のアクセス元" },
      { url: "http://localhost:5173", description: "ローカル開発環境" },
    ],
  }))
  .get("/docs", Scalar({ url: "/api/v1/docs/spec.json" }));

// RPC クライアントは AppType から呼べるパスと入出力を読み取る。
// base.openapi() を別の文で呼ぶとそのルートは AppType に入らないので、ルートはこのチェーンに足す。
const app = base
  .openapi(...systemHandlers.statusHandler)
  .openapi(...platformHandlers.getPlatformHandler)
  .openapi(...markHandlers.listMarksHandler)
  .openapi(...markHandlers.getMarkHandler)
  .openapi(...markHandlers.registerMarkHandler);

export type AppType = typeof app;
export default app;
