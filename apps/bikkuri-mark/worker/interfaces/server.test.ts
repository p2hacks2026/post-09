import { exports } from "cloudflare:workers";
import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import { Hono } from "hono";
import { hc } from "hono/client";
import { HTTPException } from "hono/http-exception";
import { describe, expect, it, vi } from "vitest";
import { defaultHook, handleError, type AppType } from "@worker/interfaces/server";

const request = (path: string) => exports.default.fetch(`http://localhost${path}`);

describe("存在しない API", () => {
  it("404 の problem document を返す", async () => {
    const res = await request("/api/v1/nothing");
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      title: "Not Found",
      status: 404,
      detail: "No route matches the request",
    });
  });
});

describe("入力の検証に失敗したとき", () => {
  const route = createRoute({
    method: "get",
    path: "/items/{id}",
    request: {
      params: z.object({ id: z.string().min(3) }),
      query: z.object({ n: z.coerce.number().int() }),
    },
    responses: { 200: { description: "ok" } },
  });
  const testApp = new OpenAPIHono({ defaultHook }).openapi(route, (c) => c.body(null, 200));

  it("422 の problem document に、通らなかった項目を errors で入れる", async () => {
    const res = await testApp.request("/items/ab?n=1");
    expect(res.status).toBe(422);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    const body = await res.json();
    expect(body).toMatchObject({
      type: "about:blank",
      title: "Unprocessable Content",
      status: 422,
      detail: "The request did not pass validation",
    });
    expect(body).toEqual(
      expect.objectContaining({ errors: [{ in: "param", path: "id", message: expect.any(String) }] }),
    );
  });

  it("最初に通らなかった種類だけを errors に入れる", async () => {
    const res = await testApp.request("/items/ab?n=x");
    const body = (await res.json()) as { errors: { in: string }[] };
    expect(new Set(body.errors.map((e) => e.in)).size).toBe(1);
  });

  it("path は Zod の issue の path を . でつなぐ", async () => {
    const nested = new OpenAPIHono({ defaultHook }).openapi(
      createRoute({
        method: "post",
        path: "/n",
        request: {
          body: {
            content: {
              "application/json": { schema: z.object({ a: z.object({ b: z.string() }) }) },
            },
          },
        },
        responses: { 200: { description: "ok" } },
      }),
      (c) => c.body(null, 200),
    );
    const res = await nested.request("/n", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ a: { b: 1 } }),
    });
    const body = (await res.json()) as { errors: { in: string; path: string }[] };
    expect(body.errors).toMatchObject([{ in: "json", path: "a.b" }]);
  });
});

describe("配列の添字を含む path", () => {
  it("添字は数字のまま . でつなぐ", async () => {
    const a = new OpenAPIHono({ defaultHook }).openapi(
      createRoute({
        method: "post",
        path: "/l",
        request: {
          body: {
            content: {
              "application/json": { schema: z.object({ items: z.array(z.object({ name: z.string() })) }) },
            },
          },
        },
        responses: { 200: { description: "ok" } },
      }),
      (c) => c.body(null, 200),
    );
    const res = await a.request("/l", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ name: 1 }] }),
    });
    const body = (await res.json()) as { errors: { path: string }[] };
    expect(body.errors[0]?.path).toBe("items.0.name");
  });
});

describe("例外", () => {
  const throwing = (err: unknown) => {
    const a = new Hono().onError(handleError);
    a.get("/throw", () => {
      throw err;
    });
    return a.request("/throw");
  };

  it("HTTPException は、そのステータスと message を detail にして返す", async () => {
    const res = await throwing(new HTTPException(401, { message: "need login" }));
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(await res.json()).toEqual({
      type: "about:blank",
      title: "Unauthorized",
      status: 401,
      detail: "need login",
    });
  });

  it("HTTPException の res のヘッダーを、Content-Type と Content-Length を除いて引き継ぐ", async () => {
    const res = await throwing(
      new HTTPException(401, {
        res: new Response("x", {
          status: 401,
          headers: {
            "WWW-Authenticate": 'Basic realm="r"',
            "Content-Type": "text/plain",
            "Content-Length": "1",
          },
        }),
      }),
    );
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toBe('Basic realm="r"');
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    expect(res.headers.get("content-length")).not.toBe("1");
    expect(await res.json()).toMatchObject({ status: 401, title: "Unauthorized" });
  });

  it("HTTPException の message が空なら detail を入れない", async () => {
    const res = await throwing(new HTTPException(409));
    expect(await res.json()).toEqual({ type: "about:blank", title: "Conflict", status: 409 });
  });

  it("そのほかの例外は、500 で detail を入れず、console.error に出す", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = new Error("secret");
    const res = await throwing(err);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      type: "about:blank",
      title: "Internal Server Error",
      status: 500,
    });
    expect(spy).toHaveBeenCalledWith(err);
    spy.mockRestore();
  });
});

type OpenAPIDocument = {
  openapi: string;
  paths: Record<string, unknown>;
};

describe("OpenAPI のドキュメント", () => {
  const fetchDocument = async () =>
    (await request("/api/v1/docs/spec.json")).json<OpenAPIDocument>();

  // サンプルのルートは消される前提なので、残る /status だけを名指しする
  it("API のパスを /api/v1 から載せる", async () => {
    const doc = await fetchDocument();
    const paths = Object.keys(doc.paths);
    expect(doc.openapi).toBe("3.1.0");
    expect(paths).toContain("/api/v1/status");
    expect(paths.filter((path) => !path.startsWith("/api/v1/"))).toEqual([]);
  });

  it("閲覧画面の HTML を返す", async () => {
    const res = await request("/api/v1/docs");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
  });
});

describe("Hono RPC", () => {
  it("hc<AppType> のクライアントで API を呼べる", async () => {
    const client = hc<AppType>("http://localhost", {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        exports.default.fetch(new Request(input, init)),
    });
    const res = await client.api.v1.status.$get();
    expect(await res.json()).toEqual({ status: "ok" });
  });
});
