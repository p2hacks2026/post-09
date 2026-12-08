import { z } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export const problemSchema = z
  .object({
    type: z.literal("about:blank"),
    title: z.string(),
    status: z.number(),
    detail: z.string().optional(),
    errors: z
      .array(
        z.object({
          in: z.enum(["param", "query", "json", "form", "header", "cookie"]),
          path: z.string(),
          message: z.string(),
        }),
      )
      .optional(),
  })
  .openapi("Problem");

/**
 * problem document で返す応答を、`createRoute` の `responses` に書く形で作る。
 *
 * @param description - OpenAPI のドキュメントに載せる、応答の説明
 * @returns `responses` の 1 つのステータスに書く値
 */
export const problemResponse = (description: string) => ({
  description,
  content: { "application/problem+json": { schema: problemSchema } },
});

const titles: Partial<Record<number, string>> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  410: "Gone",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
};

/**
 * ステータスの理由句を返す。problem document の `title` に使う。
 *
 * @param status - HTTP のステータス
 * @returns 理由句（`Not Found` など）。表にないステータスは `Error`
 */
export const problemTitle = (status: number) => titles[status] ?? "Error";

/**
 * RFC 9457 の problem document で応答する。
 * status は、ルートの responses に書いたステータスだけを型で受け付ける。
 *
 * @param c - Hono の Context
 * @param status - 応答のステータス
 * @param detail - 何が起きたかの説明。省くと `detail` を入れない
 * @returns `Content-Type: application/problem+json` の応答
 */
export function problem<S extends ContentfulStatusCode>(c: Context, status: S, detail?: string) {
  const body =
    detail === undefined
      ? { type: "about:blank" as const, title: problemTitle(status), status }
      : { type: "about:blank" as const, title: problemTitle(status), status, detail };
  return c.json(body, status, { "Content-Type": "application/problem+json" });
}
