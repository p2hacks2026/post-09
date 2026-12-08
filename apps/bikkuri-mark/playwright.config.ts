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
      // Storybook のビルドは要らないので、pnpm build でなく vite build だけを実行する
      command: "vite build && vite preview --port 4173 --strictPort",
      url: "http://localhost:4173/api/v1/status",
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  }),
});
