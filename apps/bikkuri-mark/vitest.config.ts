import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// テストの D1 にマイグレーションを適用するため、Node.js の側で SQL を読み、binding で Worker の側へ渡す
const migrations = await readD1Migrations("./worker/db/migrations");

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
    }),
  ],
  test: {
    include: ["worker/**/*.test.ts", "shared/**/*.test.ts"],
    setupFiles: ["./worker/test/apply-migrations.ts"],
  },
});
