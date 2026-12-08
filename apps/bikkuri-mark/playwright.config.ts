import { defineConfig, devices } from "@playwright/test";

// ビルドした画面と Worker を vite preview で動かし、ブラウザから通しで確かめる（docs/develop/testing.md）
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:4173",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Storybook のビルドは要らないので、pnpm build でなく vite build だけを実行する
    command: "vite build && vite preview --port 4173 --strictPort",
    url: "http://localhost:4173/api/v1/status",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
