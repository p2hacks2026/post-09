import { expect, test } from "@playwright/test";

// 読み上げの名前は画面に出ず、消えたり変わったりしても見た目では気づけないので、テストで確かめる
test("ステップの数と、完了したステップの数を読み上げる", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-stepindicator--all&viewMode=story");
  for (const completed of [0, 1, 2, 3]) {
    await expect(page.getByRole("img", { name: `3 ステップ中 ${completed} ステップ完了`, exact: true })).toBeVisible();
  }
});
