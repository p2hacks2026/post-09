import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import { Data, Effect } from "effect";
import { describe, expect, it, vi } from "vitest";
import { DatabaseError } from "@worker/error/database";
import { problem, problemResponse } from "@worker/error/problem";
import type { Bindings } from "@worker/interfaces/bindings";
import { handleError } from "@worker/interfaces/server";
import { createEffectHandler, createHandler } from "./handler";

const responses = {
  200: {
    description: "ok",
    content: { "application/json": { schema: z.object({ id: z.string() }) } },
  },
};

describe("createHandler", () => {
  it("入力を受け取るルートに、problemResponse で書いた 422 の応答を足す", () => {
    const [route] = createHandler(
      createRoute({
        method: "get",
        path: "/items/{id}",
        request: { params: z.object({ id: z.string() }) },
        responses,
      }),
      (c) => c.json({ id: c.req.valid("param").id }, 200),
    );
    expect(route.responses).toHaveProperty("422", problemResponse("リクエストの形式が不正です"));
  });

  it("入力を受け取らないルートには、422 の応答を足さない", () => {
    const [route] = createHandler(
      createRoute({ method: "get", path: "/items", responses }),
      (c) => c.json({ id: "a" }, 200),
    );
    expect(route.responses).not.toHaveProperty("422");
  });

  it("ルートに書いた 422 の応答は、そのまま使う", () => {
    const own = problemResponse("独自の説明");
    const [route] = createHandler(
      createRoute({
        method: "get",
        path: "/items/{id}",
        request: { params: z.object({ id: z.string() }) },
        responses: { ...responses, 422: own },
      }),
      (c) => c.json({ id: c.req.valid("param").id }, 200),
    );
    expect((route.responses as Record<number, unknown>)[422]).toBe(own);
  });
});

describe("createHandler の応答の検証", () => {
  const route = createRoute({ method: "get", path: "/items", responses });
  const appWith = (body: unknown) => {
    const app = new OpenAPIHono<Bindings>();
    app.openapi(...createHandler(route, (c) => c.json(body as { id: string }, 200)));
    app.onError(handleError);
    return app;
  };

  it("本文がルートの応答のスキーマに合えば、そのまま返す", async () => {
    const res = await appWith({ id: "a" }).request("/items");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "a" });
  });

  it("本文がルートの応答のスキーマに合わなければ、500 の problem document になる", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await appWith({ id: 1 }).request("/items");
    expect(res.status).toBe(500);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
  });

  it("スキーマにないプロパティは、応答から取り除く", async () => {
    const res = await appWith({ id: "a", password: "secret" }).request("/items");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "a" });
  });
});

class ItemNotFoundError extends Data.TaggedError("ItemNotFoundError")<{ id: string }> {}

const getItem = (id: string) => {
  return id === "missing"
    ? Effect.fail(new ItemNotFoundError({ id }))
    : Effect.succeed({ id, name: `item-${id}` });
};

const itemRoute = createRoute({
  method: "get",
  path: "/items/{id}",
  request: { params: z.object({ id: z.string() }) },
  responses: {
    200: {
      description: "ok",
      content: { "application/json": { schema: z.object({ id: z.string(), name: z.string() }) } },
    },
    404: problemResponse("not found"),
    500: problemResponse("error"),
  },
});

const appOf = (tuple: readonly [ReturnType<typeof createRoute>, unknown]) => {
  const app = new OpenAPIHono<Bindings>();
  app.openapi(...(tuple as unknown as Parameters<typeof app.openapi>));
  app.onError(handleError);
  return app;
};

const itemHandler = (spy = vi.fn()) => {
  return createEffectHandler(itemRoute, (h) => {
    return h
      .input((c) => {
        return { key: c.req.valid("param").id };
      })
      .run((input) => {
        spy("run", input);
        return getItem(input.key);
      })
      .onSuccess((item, c, input) => {
        spy("onSuccess", item, input);
        return c.json(item, 200);
      })
      .onError({
        ItemNotFoundError: (error, c, input) => {
          spy("onError", error, input);
          return problem(c, 404, `no ${error.id}`);
        },
      });
  });
};

describe("createEffectHandler の動作", () => {
  it("成功したら、onSuccess に成功の値、Context、input の戻り値を渡し、その戻り値を応答にする", async () => {
    const spy = vi.fn();
    const res = await appOf(itemHandler(spy)).request("/items/a");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "a", name: "item-a" });
    expect(spy.mock.calls).toEqual([
      ["run", { key: "a" }],
      ["onSuccess", { id: "a", name: "item-a" }, { key: "a" }],
    ]);
  });

  it("失敗したら、失敗の _tag と同じ名前の onError の関数に、失敗の値と input の戻り値を渡し、その戻り値を応答にする", async () => {
    const spy = vi.fn();
    const res = await appOf(itemHandler(spy)).request("/items/missing");
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ status: 404, detail: "no missing" });
    expect(spy).toHaveBeenCalledWith("onError", new ItemNotFoundError({ id: "missing" }), { key: "missing" });
    expect(spy).not.toHaveBeenCalledWith("onSuccess", expect.anything(), expect.anything());
  });

  it("失敗が複数あるとき、_tag ごとの関数を呼ぶ", async () => {
    const [route, handler] = createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => {
          return Effect.fail(new DatabaseError({ cause: "boom" })) as Effect.Effect<
            { id: string; name: string },
            ItemNotFoundError | DatabaseError
          >;
        })
        .onSuccess((item, c) => c.json(item, 200))
        .onError({
          ItemNotFoundError: (_error, c) => problem(c, 404),
          DatabaseError: (_error, c) => problem(c, 500),
        });
    });
    const res = await appOf([route, handler]).request("/items/a");
    expect(res.status).toBe(500);
  });

  it("失敗の型が never の Effect では、onSuccess の戻り値でハンドラーを作る", async () => {
    const tuple = createEffectHandler(itemRoute, (h) => {
      return h
        .input((c) => c.req.valid("param").id)
        .run((id) => Effect.succeed({ id, name: "n" }))
        .onSuccess((item, c) => c.json(item, 200));
    });
    const res = await appOf(tuple).request("/items/a");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "a", name: "n" });
  });

  it("Effect.die で止まったら、500 の problem document になる", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const tuple = createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => Effect.die("defect") as Effect.Effect<{ id: string; name: string }>)
        .onSuccess((item, c) => c.json(item, 200));
    });
    const res = await appOf(tuple).request("/items/a");
    expect(res.status).toBe(500);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
  });

  it("onSuccess が例外を投げたら、500 の problem document になる", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const tuple = createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => Effect.succeed({ id: "a", name: "n" }))
        .onSuccess(() => {
          throw new Error("boom");
        });
    });
    const res = await appOf(tuple).request("/items/a");
    expect(res.status).toBe(500);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
  });

  it("onError の関数が例外を投げたら、500 の problem document になる", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const tuple = createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => getItem("missing"))
        .onSuccess((item, c) => c.json(item, 200))
        .onError({
          ItemNotFoundError: () => {
            throw new Error("boom");
          },
        });
    });
    const res = await appOf(tuple).request("/items/a");
    expect(res.status).toBe(500);
  });
});

describe("createEffectHandler の出力", () => {
  it("入力を受け取るルートに、422 の応答を足したタプルを返す", () => {
    const [route] = itemHandler();
    expect(route.responses).toHaveProperty("422", problemResponse("リクエストの形式が不正です"));
  });
});

describe("createEffectHandler の型の検査", () => {
  const ok = { id: "a", name: "n" };

  it("onError に、失敗の _tag のどれかを書いていないと型エラーになる", () => {
    createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => Effect.fail(new DatabaseError({ cause: 1 })) as Effect.Effect<typeof ok, DatabaseError | ItemNotFoundError>)
        .onSuccess((item, c) => c.json(item, 200))
        // @ts-expect-error DatabaseError を書いていない
        .onError({ ItemNotFoundError: (_e, c) => problem(c, 404) });
    });
  });

  it("onError に、失敗にない _tag を書くと型エラーになる", () => {
    createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => getItem("a"))
        .onSuccess((item, c) => c.json(item, 200))
        .onError({
          ItemNotFoundError: (_e, c) => problem(c, 404),
          // @ts-expect-error 失敗にない _tag
          OtherError: (_e, c) => problem(c, 500),
        });
    });
  });

  it("onSuccess が、ルートの responses にないステータスを返すと型エラーになる", () => {
    createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => Effect.succeed(ok))
        // @ts-expect-error 418 は responses にない
        .onSuccess((item, c) => c.json(item, 418));
    });
  });

  it("onSuccess が、responses のスキーマに合わない本文を返すと型エラーになる", () => {
    createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => Effect.succeed(ok))
        // @ts-expect-error 本文が 200 のスキーマに合わない
        .onSuccess((_item, c) => c.json({ id: 1 }, 200));
    });
  });

  it("onError の関数が、responses にないステータスを返すと型エラーになる", () => {
    createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => getItem("a"))
        .onSuccess((item, c) => c.json(item, 200))
        .onError({
          // @ts-expect-error 409 は responses にない
          ItemNotFoundError: (_e, c) => problem(c, 409),
        });
    });
  });

  it("失敗の型があるのに onError を呼ばずに終えると、createEffectHandler の呼び出しが型エラーになる", () => {
    // @ts-expect-error onError を呼んでいない
    createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => getItem("a"))
        .onSuccess((item, c) => c.json(item, 200));
    });
  });

  it("コールバックが何も返さないと、createEffectHandler の呼び出しが型エラーになる", () => {
    // 呼ばずに型だけ検査する。何も返さないコールバックは実行時に失敗する
    void (() => {
      // @ts-expect-error 何も返していない
      createEffectHandler(itemRoute, (h) => {
        h.input(() => ({}));
      });
    });
  });

  it("失敗の型が never のとき、onError を呼ぶと型エラーになる", () => {
    createEffectHandler(itemRoute, (h) => {
      return (
        h
          .input(() => ({}))
          .run(() => Effect.succeed(ok))
          .onSuccess((item, c) => c.json(item, 200))
          // @ts-expect-error never のときは onError を持たない
          .onError({})
      );
    });
  });

  it("onError の関数の失敗の値は、その _tag のエラーの型になる", () => {
    createEffectHandler(itemRoute, (h) => {
      return h
        .input(() => ({}))
        .run(() => getItem("a"))
        .onSuccess((item, c) => c.json(item, 200))
        .onError({
          ItemNotFoundError: (error, c) => {
            const id: string = error.id;
            return problem(c, 404, id);
          },
        });
    });
  });
});
