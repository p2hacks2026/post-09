import { expect, test } from "@playwright/test";

// コメントを読めることがマーカーの目的。開閉の状態は見た目のほか、読み上げでも分かる必要がある
test("閉じたマーカーをタップすると開いてコメントが見え、もう一度タップすると閉じる", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-bikkurimarker--closed&viewMode=story");
  const marker = page.getByRole("button", { name: "危ないよのびっくり" });
  const comment = page.getByText("油性ペンが置きっぱなしで、キャップが外れている");
  await expect(marker).toHaveAttribute("aria-expanded", "false");
  await expect(comment).toBeHidden();
  await marker.click();
  await expect(marker).toHaveAttribute("aria-expanded", "true");
  await expect(comment).toBeVisible();
  // 開いている間はコメントを選択できるよう、ボタンではなく開いた四角が、タップを受けて閉じる
  await comment.click();
  await expect(comment).toBeHidden();
});

// 書かれた内容を写したり調べたりできるよう、開いたコメントは選択できる。選択するための操作では閉じない
test("開いたマーカーのコメントは選択でき、選択しても閉じない", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-bikkurimarker--open&viewMode=story");
  const marker = page.getByRole("button", { name: "危ないよのびっくり" });
  const comment = page.getByText("油性ペンが置きっぱなしで、キャップが外れている");
  // スマートフォンでは長押しで選び、そのあとにクリックは起きない。ダブルクリックは選ぶ前に 1 回目のクリックが起きて閉じてしまうので、
  // 長押しと同じく、クリックが起きる時点で文字が選択されているドラッグで選ぶ
  const box = await comment.boundingBox();
  if (!box) throw new Error("見つからない");
  await page.mouse.move(box.x + 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  // e2e の型検査には DOM の型を入れていないので、window は書かず、要素の ownerDocument から選択を取る
  expect(await comment.evaluate((el) => el.ownerDocument.getSelection()?.toString() ?? "")).not.toBe("");
  await expect(marker).toHaveAttribute("aria-expanded", "true");
});
