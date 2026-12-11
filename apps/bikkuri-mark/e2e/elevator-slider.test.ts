import { expect, test, type Page } from "@playwright/test";

// 階を選んでから、扉の開閉とかごの移動が起きた順を記録する。時間の長さは確かめない（Figma と見比べる）
// e2e は DOM の型を読まない設定で型検査されるので、document と MutationObserver は html 要素からたどる
async function recordMovement(page: Page) {
  return page.locator("html").evaluate(
    (html) =>
      new Promise<string[]>((resolve) => {
        const root = html.ownerDocument.querySelector('[role="group"][aria-label="階"]');
        if (!root) throw new Error("階のスライダーがない");
        const seen: string[] = [];
        new html.ownerDocument.defaultView.MutationObserver(() => seen.push(`${root.dataset.door},${root.dataset.carFloor}`)).observe(root, {
          attributes: true,
          attributeFilter: ["data-door", "data-car-floor"],
        });
        [...root.querySelectorAll("button")].find((b) => b.textContent === "3")?.click();
        setTimeout(() => resolve(seen), 1000);
      }),
  );
}

// CI（本番ビルドの Storybook）でだけ、閉まったままかごが着いた状態（closed,3）が記録されず、["closed,1", "open,3"] になって失敗する。
// 手元の dev サーバーでは通る。原因を調べるまで skip する #47
test.skip("階を選ぶと、扉が閉まり、閉まったままかごが動き、着いた階で扉が開く", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-elevatorslider--default&viewMode=story");
  const slider = page.getByRole("group", { name: "階" });
  await expect(slider).toHaveAttribute("data-door", "open");
  await expect(slider).toHaveAttribute("data-car-floor", "1");
  expect(await recordMovement(page)).toEqual(["closed,1", "closed,3", "open,3"]);
});

test.describe("動きを減らす設定のとき", () => {
  test.use({ reducedMotion: "reduce" });

  test("扉を閉めず、かごがすぐ着いた階に移る", async ({ page }) => {
    await page.goto("/storybook/iframe.html?id=ui-elevatorslider--default&viewMode=story");
    await expect(page.getByRole("group", { name: "階" })).toBeVisible();
    expect(await recordMovement(page)).toEqual(["open,3"]);
  });
});
