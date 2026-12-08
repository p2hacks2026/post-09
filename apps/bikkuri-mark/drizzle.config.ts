import { defineConfig } from "drizzle-kit";

// マイグレーションの SQL を作るためだけに使う。適用は wrangler d1 migrations apply で行う
export default defineConfig({
  dialect: "sqlite",
  schema: "./worker/db/schema.ts",
  out: "./worker/db/migrations",
});
