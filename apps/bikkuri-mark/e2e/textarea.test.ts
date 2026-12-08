import { expect, test } from "@playwright/test";

// 140 字が収まることは #8 の要件で、崩れると利用者が書いた文を読み返せない。
// 高さは rows、余白、文字の大きさ、行の高さの組み合わせで決まり、どれを変えても崩れうる
test("スマホの幅のテキストボックスに 140 字を入れても、スクロールせずに全文が見える", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-textarea--filled&viewMode=story");
  const textbox = page.getByRole("textbox", { name: "テキスト" });
  await expect(textbox).toHaveValue(/.{140}/u);
  const overflow = await textbox.evaluate((el) => el.scrollHeight - el.clientHeight);
  expect(overflow).toBe(0);
});
