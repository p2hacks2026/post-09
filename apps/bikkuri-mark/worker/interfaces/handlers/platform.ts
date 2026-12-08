import { createRoute } from "@hono/zod-openapi";
import { getPlatform } from "@worker/platform/get";
import { platformPayload } from "@worker/interfaces/payloads/platform";
import { createEffectHandler } from "./handler";

const platformHandlers = {
  getPlatformHandler: createEffectHandler(
    createRoute({
      method: "get",
      path: "/platform",
      tags: ["Platform API"],
      summary: "プラットフォームの名前を取得する",
      responses: {
        200: {
          description: "プラットフォームの名前",
          content: { "application/json": { schema: platformPayload } },
        },
      },
    }),
    (h) => {
      return h
        .input(() => {
          return {};
        })
        .run(() => {
          return getPlatform();
        })
        .onSuccess((platform, c) => {
          return c.json(platform, 200);
        });
    },
  ),
};

export default platformHandlers;
