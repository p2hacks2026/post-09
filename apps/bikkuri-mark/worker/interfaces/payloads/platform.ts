import { z } from "@hono/zod-openapi";

export const platformPayload = z.object({
  name: z.string().openapi({ example: "Cloudflare" }),
});
