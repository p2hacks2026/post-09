import { expect, test } from "@playwright/test";

test("画面のボタンから API を呼び、返った名前を表示する", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "get name" }).click();
  await expect(page.getByRole("button", { name: "get name" })).toHaveText("Name from API is: Cloudflare");
});
