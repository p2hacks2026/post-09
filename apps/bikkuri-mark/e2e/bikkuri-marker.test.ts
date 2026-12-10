import { expect, test } from "@playwright/test";

// コメントを読めることがマーカーの目的。開閉の状態は見た目のほか、読み上げでも分かる必要がある
test("閉じたマーカーをタップすると開いてコメントが見え、もう一度タップすると閉じる", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-bikkurimarker--closed&viewMode=story");
  const marker = page.getByRole("button", { name: "危ないよのびっくり" });
  const comment = page.getByText("ホワイトボードの横に油性ペンが置いてある");
  await expect(marker).toHaveAttribute("aria-expanded", "false");
  await expect(comment).toBeHidden();
  await marker.click();
  await expect(marker).toHaveAttribute("aria-expanded", "true");
  await expect(comment).toBeVisible();
  await marker.click();
  await expect(comment).toBeHidden();
});
