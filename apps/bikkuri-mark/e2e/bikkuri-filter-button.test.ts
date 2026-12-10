import { expect, test } from "@playwright/test";

// 押されているかは aria-pressed でしか読み上げに伝わらず、見た目では確かめられないので、テストで確かめる
test("種類の名前で読み上げ、押すたびに押されている状態が切り替わる", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-bikkurifilterbutton--default&viewMode=story");
  const button = page.getByRole("button", { name: "危ないよ", exact: true });
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
});
