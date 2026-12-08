import { createMiddleware } from "hono/factory";
import { logger } from "hono/logger";
import { problem } from "@worker/error/problem";
import { envSchema, type Bindings } from "@worker/interfaces/bindings";

export { logger };

export const envValidation = createMiddleware<Bindings>(async (c, next) => {
  const validatedEnv = envSchema.safeParse(c.env);
  if (!validatedEnv.success) {
    console.error(validatedEnv.error);
    return problem(c, 500);
  }
  return await next();
});
