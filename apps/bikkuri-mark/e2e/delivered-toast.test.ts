import { expect, test } from "@playwright/test";

// 画面に出たときに読み上げられるのは role="status" の要素で、見た目では確かめられない
test("配達トーストは、status として読み上げる", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-deliveredtoast--default&viewMode=story");
  await expect(page.getByRole("status")).toHaveText("事務局にお届けします！");
});
