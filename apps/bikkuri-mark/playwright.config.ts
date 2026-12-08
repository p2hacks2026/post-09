import { defineConfig, devices } from "@playwright/test";

// ビルドした画面と Worker を vite preview で動かし、ブラウザから通しで確かめる（docs/develop/testing.md）
// E2E_DEV_SERVER_URL があれば、起動済みの dev サーバーにつなぎ、ビルドもサーバーの起動もしない（pnpm test:e2e:dev）
const devServerURL = process.env.E2E_DEV_SERVER_URL;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: devServerURL ?? "http://localhost:4173",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  ...(devServerURL === undefined && {
    webServer: {
      // コンポーネントのテストは /storybook/ の story を開くので、Storybook も build と同じ場所にビルドする。
      // 型の検査は CI の別の job で行うので、pnpm build の tsc -b は実行しない
      command:
        "vite build && storybook build -o dist/client/storybook --quiet && vite preview --port 4173 --strictPort",
      url: "http://localhost:4173/api/v1/status",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  }),
});
