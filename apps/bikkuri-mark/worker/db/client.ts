import { drizzle } from "drizzle-orm/d1";
import * as schema from "@worker/db/schema";

/**
 * D1 の binding から、`worker/db/schema.ts` のテーブルを型付きで扱う Drizzle のクライアントを作る。
 *
 * @param d1 - D1 の binding（ハンドラーでは `c.env.DB`、テストでは `cloudflare:workers` の `env.DB`）
 * @returns Drizzle のクライアント
 */
export const createDb = (d1: D1Database) => {
  return drizzle(d1, { schema });
};

export type Db = ReturnType<typeof createDb>;
