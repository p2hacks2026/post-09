import { expect, test } from "@playwright/test";

// 文字とマークは読み上げず、全体を 1 つの画像として「MARK」と読み上げる。見た目では確かめられない
test("ロゴは「MARK」という名前の画像として読み上げる", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-logo--default&viewMode=story");
  await expect(page.getByRole("img", { name: "MARK", exact: true })).toBeVisible();
});
