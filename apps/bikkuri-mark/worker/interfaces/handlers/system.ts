import { createRoute, z } from "@hono/zod-openapi";
import { createHandler } from "./handler";

const systemHandlers = {
  statusHandler: createHandler(
    createRoute({
      method: "get",
      path: "/status",
      tags: ["System API"],
      summary: "サーバの状態を取得する",
      responses: {
        200: {
          description: "サーバは稼働しています",
          content: {
            "application/json": {
              schema: z.object({ status: z.literal("ok") }),
            },
          },
        },
      },
    }),
    (c) => c.json({ status: "ok" as const }, 200),
  ),
};

export default systemHandlers;
