import { createRoute } from "@hono/zod-openapi";
import { createDb } from "@worker/db/client";
import type { DatabaseError } from "@worker/error/database";
import { problem, problemResponse } from "@worker/error/problem";
import { markIdParam, markListPayload, markPayload } from "@worker/interfaces/payloads/mark";
import { getMark } from "@worker/mark/get";
import { listMarks } from "@worker/mark/list";
import { registerMark } from "@worker/mark/register";
import { createEffectHandler } from "./handler";

const logDatabaseError = (error: DatabaseError) => {
  console.error(error.cause);
};

const markHandlers = {
  listMarksHandler: createEffectHandler(
    createRoute({
      method: "get",
      path: "/marks",
      tags: ["Mark API"],
      summary: "登録されたすべてのシールを取得する",
      responses: {
        200: {
          description: "登録されたすべてのシール。登録がなければ空の配列",
          content: { "application/json": { schema: markListPayload } },
        },
        500: problemResponse("保存先の読み込みに失敗した"),
      },
    }),
    (h) => {
      return h
        .input((c) => {
          return { db: createDb(c.env.DB) };
        })
        .run((input) => {
          return listMarks(input.db);
        })
        .onSuccess((marks, c) => {
          return c.json({ marks }, 200);
        })
        .onError({
          DatabaseError: (error, c) => {
            logDatabaseError(error);
            return problem(c, 500);
          },
        });
    },
  ),
  getMarkHandler: createEffectHandler(
    createRoute({
      method: "get",
      path: "/marks/{id}",
      tags: ["Mark API"],
      summary: "1 枚のシールを取得する",
      request: { params: markIdParam },
      responses: {
        200: {
          description: "その ID のシールが登録されている",
          content: { "application/json": { schema: markPayload } },
        },
        404: problemResponse("その ID のシールが登録されていない"),
        500: problemResponse("保存先の読み込みに失敗した"),
      },
    }),
    (h) => {
      return h
        .input((c) => {
          return { db: createDb(c.env.DB), id: c.req.valid("param").id };
        })
        .run((input) => {
          return getMark(input.db, input.id);
        })
        .onSuccess((mark, c) => {
          return c.json(mark, 200);
        })
        .onError({
          MarkNotFoundError: (_error, c) => {
            return problem(c, 404);
          },
          DatabaseError: (error, c) => {
            logDatabaseError(error);
            return problem(c, 500);
          },
        });
    },
  ),
  registerMarkHandler: createEffectHandler(
    createRoute({
      method: "post",
      path: "/marks",
      tags: ["Mark API"],
      summary: "シールを登録する",
      description: [
        "- 409 のときは、保存済みの内容を変えない",
        "- 同時に同じ ID を登録したときは、先に保存したほうに 201、保存できなかったほうに 409 を返す",
      ].join("\n"),
      request: {
        body: { required: true, content: { "application/json": { schema: markPayload } } },
      },
      responses: {
        201: {
          description: "登録した。本文は登録したシール",
          content: { "application/json": { schema: markPayload } },
        },
        409: problemResponse("その ID のシールがすでに登録されている"),
        500: problemResponse("保存先への書き込みに失敗した"),
      },
    }),
    (h) => {
      return h
        .input((c) => {
          return { db: createDb(c.env.DB), mark: c.req.valid("json") };
        })
        .run((input) => {
          return registerMark(input.db, input.mark);
        })
        .onSuccess((mark, c) => {
          return c.json(mark, 201);
        })
        .onError({
          MarkAlreadyRegisteredError: (_error, c) => {
            return problem(c, 409);
          },
          DatabaseError: (error, c) => {
            logDatabaseError(error);
            return problem(c, 500);
          },
        });
    },
  ),
};

export default markHandlers;
