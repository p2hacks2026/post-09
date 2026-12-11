import { expect, test } from "@playwright/test";

// 140 字が収まることは #8 の要件で、収まらないと入力した文章全体を確認できない。
// 高さは rows、パディング、フォントサイズ、line-height の組み合わせで決まり、どれを変えても 140 字が収まらなくなることがある
// 絵文字の組み合わせは見た目の 1 文字として数える（isValidComment と同じ数え方）
test("入力した字数を「字数 / 140」で表示する", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-textarea--default&viewMode=story");
  await expect(page.getByText("0 / 140")).toBeVisible();
  await page.getByRole("textbox", { name: "テキスト" }).fill("あい👨‍👩‍👧");
  await expect(page.getByText("3 / 140")).toBeVisible();
});

test("スマホの幅のテキストボックスに 140 字を入れても、スクロールせずに全文が見える", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-textarea--filled&viewMode=story");
  const textbox = page.getByRole("textbox", { name: "テキスト" });
  await expect(textbox).toHaveValue(/.{140}/u);
  const overflow = await textbox.evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(overflow).toBe(0);
});
