import { z } from "zod";

// wrangler.jsonc の vars と、.dev.vars に書いた値を検証する
export const envSchema = z.object({
  MODE: z.enum(["dev", "prod"]),
});

type EnvValidated = z.infer<typeof envSchema>;

// D1 などの binding は Wrangler が渡すので検証せず、wrangler.jsonc から作った型（worker-configuration.d.ts）を使う
type Resources = Pick<Env, "DB">;

export type Bindings = {
  Bindings: EnvValidated & Resources;
};
