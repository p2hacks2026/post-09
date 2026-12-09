import { expect, test, type Page } from "@playwright/test";

const storyURL = "/storybook/iframe.html?id=画面-登録画面--default&viewMode=story";

const steps = (page: Page, completed: number) =>
  page.getByRole("img", { name: `3 ステップ中 ${completed} ステップ完了`, exact: true });

// MapLibre は地図の canvas に role="region" と名前 "Map" を付ける
const map = (page: Page) => page.getByRole("region", { name: "Map" });

// 拡大の動きの途中のタップは受け付けないので、「！」が置かれるまでタップし直す
async function selectAreaAndPlace(page: Page) {
  await map(page).click();
  await expect(steps(page, 1)).toBeVisible();
  await expect(async () => {
    await map(page).click();
    await expect(page.getByRole("img", { name: "置いたびっくり" })).toBeVisible({ timeout: 500 });
  }).toPass();
}

test("エリア、ピン、コメントを入力して種類を押すと、閲覧画面に遷移する", async ({ page }) => {
  await page.goto(storyURL);
  await expect(steps(page, 0)).toBeVisible();
  await selectAreaAndPlace(page);
  await expect(steps(page, 2)).toBeVisible();
  await page.getByRole("textbox", { name: "コメント" }).fill("ホワイトボードの横に油性ペン");
  await expect(steps(page, 3)).toBeVisible();
  await page.getByRole("button", { name: "危ないよ" }).click();
  await expect(page).toHaveURL(/\/\?mark=demo$/);
});

test("エリアを選び直すと、エリアと「！」を消し、コメントは残す", async ({ page }) => {
  await page.goto(storyURL);
  await selectAreaAndPlace(page);
  await page.getByRole("textbox", { name: "コメント" }).fill("油性ペン");
  await page.getByRole("button", { name: "戻る" }).click();
  await expect(steps(page, 0)).toBeVisible();
  await expect(page.getByRole("img", { name: "置いたびっくり" })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "コメント" })).toHaveValue("油性ペン");
});

test("階を切り替えると、エリアと「！」を消す", async ({ page }) => {
  await page.goto(storyURL);
  await selectAreaAndPlace(page);
  await page.getByRole("button", { name: "2", exact: true }).click();
  await expect(steps(page, 0)).toBeVisible();
  await expect(page.getByRole("img", { name: "置いたびっくり" })).toHaveCount(0);
});
