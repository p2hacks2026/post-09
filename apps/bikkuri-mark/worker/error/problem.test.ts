import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { hc } from "hono/client";
import { describe, expect, it } from "vitest";
import { problem, problemResponse, problemSchema } from "@worker/error/problem";

const route = createRoute({
  method: "get",
  path: "/items/{id}",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    200: {
      description: "ok",
      content: { "application/json": { schema: z.object({ id: z.string() }) } },
    },
    404: problemResponse("見つからない"),
    409: problemResponse("競合した"),
  },
});

const app = new OpenAPIHono().openapi(route, (c) => {
  const { id } = c.req.valid("param");
  if (id === "missing") {
    return problem(c, 404, "no such item");
  }
  if (id === "conflict") {
    return problem(c, 409);
  }
  return c.json({ id }, 200);
});

describe("problem の型", () => {
  it("responses にないステータスを渡すと、型エラーになる", () => {
    // @ts-expect-error 500 は responses にない
    new OpenAPIHono().openapi(route, (c) => problem(c, 500));
  });
});

describe("problem", () => {
  it("Content-Type を application/problem+json にして、title、status、detail を本文に入れる", async () => {
    const res = await app.request("/items/missing");
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      title: "Not Found",
      status: 404,
      detail: "no such item",
    });
  });

  it("detail を渡さないときは、本文に detail を入れない", async () => {
    const res = await app.request("/items/conflict");
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ type: "about:blank", title: "Conflict", status: 409 });
  });

  it.each([
    [400, "Bad Request"],
    [401, "Unauthorized"],
    [403, "Forbidden"],
    [404, "Not Found"],
    [409, "Conflict"],
    [410, "Gone"],
    [422, "Unprocessable Content"],
    [429, "Too Many Requests"],
    [500, "Internal Server Error"],
    [502, "Bad Gateway"],
    [503, "Service Unavailable"],
    [418, "Error"],
  ] as const)("ステータス %i の title は %s", async (status, title) => {
    const statusApp = new OpenAPIHono().get("/", (c) => problem(c, status));
    const res = await statusApp.request("/");
    expect(res.status).toBe(status);
    expect(((await res.json()) as { title: string }).title).toBe(title);
  });
});

describe("problemResponse", () => {
  it("application/problem+json の応答の定義を返す", () => {
    expect(problemResponse("見つからない")).toEqual({
      description: "見つからない",
      content: { "application/problem+json": { schema: problemSchema } },
    });
  });

  it("OpenAPI のドキュメントで、応答の content が application/problem+json になり、Problem を参照する", async () => {
    const doc = app.getOpenAPI31Document({ openapi: "3.1.0", info: { title: "t", version: "1" } });
    const responses = doc.paths?.["/items/{id}"]?.get?.responses;
    const notFound = responses?.["404"];
    const content = notFound !== undefined && "content" in notFound ? notFound.content : undefined;
    expect(Object.keys(content ?? {})).toEqual(["application/problem+json"]);
    expect(doc.components?.schemas).toHaveProperty("Problem");
  });
});

describe("problemSchema", () => {
  it("type が about:blank で、errors を省略できる本文を通す", () => {
    expect(
      problemSchema.safeParse({ type: "about:blank", title: "Not Found", status: 404 }).success,
    ).toBe(true);
    expect(
      problemSchema.safeParse({
        type: "about:blank",
        title: "Unprocessable Content",
        status: 422,
        errors: [{ in: "query", path: "a.b", message: "Required" }],
      }).success,
    ).toBe(true);
  });

  it("type が about:blank でない本文を通さない", () => {
    expect(
      problemSchema.safeParse({ type: "https://example.com", title: "x", status: 404 }).success,
    ).toBe(false);
  });
});

describe("Hono RPC の型", () => {
  it("responses に書いたエラーのステータスごとに、本文を problemSchema の型で読める", async () => {
    const client = hc<typeof app>("http://localhost", { fetch: app.request });
    const res = await client.items[":id"].$get({ param: { id: "missing" } });
    expect(res.status).toBe(404);
    if (res.status === 404 || res.status === 409) {
      const body = await res.json();
      const parsed: z.infer<typeof problemSchema> = body;
      expect(parsed.title).toBe("Not Found");
    }
  });
});
