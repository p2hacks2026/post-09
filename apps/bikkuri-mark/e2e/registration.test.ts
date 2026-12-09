import { expect, test, type Page } from "@playwright/test";

const storyURL = "/storybook/iframe.html?id=画面-登録画面--default&viewMode=story";

const steps = (page: Page, completed: number) =>
  page.getByRole("img", { name: `3 ステップ中 ${completed} ステップ完了`, exact: true });

// MapLibre は地図の canvas に role="region" と名前 "Map" を付ける
const map = (page: Page) => page.getByRole("region", { name: "Map" });
const comment = (page: Page) => page.getByRole("textbox", { name: "コメント" });

// 拡大の動きの途中のタップは受け付けないので、「！」が置かれるまでタップし直す
async function selectAreaAndPlace(page: Page) {
  await map(page).click();
  await expect(steps(page, 1)).toBeVisible();
  await expect(async () => {
    await map(page).click();
    await expect(page.getByRole("img", { name: "置いたびっくり" })).toBeVisible({ timeout: 500 });
  }).toPass();
}

test("ステップごとに画面が切り替わり、びっくりボタンを押すと閲覧画面に遷移する", async ({ page }) => {
  await page.goto(storyURL);
  await expect(page.getByText("どの辺ですか？")).toBeVisible();
  await map(page).click();
  await expect(page.getByText("ピンを指してください")).toBeVisible();
  await expect(comment(page)).toHaveCount(0);
  await expect(async () => {
    await map(page).click();
    await expect(page.getByRole("img", { name: "置いたびっくり" })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(comment(page)).toBeVisible();
  await expect(page.getByText("ピンを指してください")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "階" })).toHaveCount(0);
  await comment(page).fill("ホワイトボードの横に油性ペン");
  await expect(steps(page, 3)).toBeVisible();
  await page.getByRole("button", { name: "危ないよ" }).click();
  await expect(page).toHaveURL(/\/\?mark=demo$/);
});

test("戻ると、エリアと「！」を消してエリアの画面に戻り、コメントは残す", async ({ page }) => {
  await page.goto(storyURL);
  await selectAreaAndPlace(page);
  await comment(page).fill("油性ペン");
  await page.getByRole("button", { name: "戻る" }).click();
  await expect(page.getByText("どの辺ですか？")).toBeVisible();
  await expect(steps(page, 0)).toBeVisible();
  await expect(page.getByRole("img", { name: "置いたびっくり" })).toHaveCount(0);
  await selectAreaAndPlace(page);
  await expect(comment(page)).toHaveValue("油性ペン");
});

test("ピンの画面では、階のスライダーを出さない", async ({ page }) => {
  await page.goto(storyURL);
  await expect(page.getByRole("group", { name: "階" })).toBeVisible();
  await map(page).click();
  await expect(page.getByText("ピンを指してください")).toBeVisible();
  await expect(page.getByRole("group", { name: "階" })).toHaveCount(0);
});
