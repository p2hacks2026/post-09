import { expect, test, type Page } from "@playwright/test";

const registerURL = "/register/demo";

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
  await page.goto(registerURL);
  await expect(page.getByText("どの辺ですか？")).toBeVisible();
  await map(page).click();
  await expect(page.getByText("ピンを指してください")).toBeVisible();
  await expect(comment(page)).toBeHidden();
  await expect(async () => {
    await map(page).click();
    await expect(page.getByRole("img", { name: "置いたびっくり" })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(comment(page)).toBeVisible();
  await expect(page.getByText("ピンを指してください")).toBeHidden();
  await expect(page.getByRole("group", { name: "階" })).toBeHidden();
  await comment(page).fill("ホワイトボードの横に油性ペン");
  await expect(steps(page, 3)).toBeVisible();
  await page.getByRole("button", { name: "危ないよ" }).click();
  await expect(page).toHaveURL(/\/\?mark=demo$/);
});

test("戻ると、エリアと「！」を消してエリアの画面に戻り、コメントは残す", async ({ page }) => {
  await page.goto(registerURL);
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
  await page.goto(registerURL);
  await expect(page.getByRole("group", { name: "階" })).toBeVisible();
  await map(page).click();
  await expect(page.getByText("ピンを指してください")).toBeVisible();
  await expect(page.getByRole("group", { name: "階" })).toBeHidden();
});

// ソフトウェアキーボードが開くとレイアウトごと縮めるブラウザ（Android の Firefox など）を、表示領域の高さを縮めて再現する
test("キーボードが開くと、地図を縮めずに画面全体を押し上げて、びっくりボタンを見せる", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(registerURL);
  await selectAreaAndPlace(page);
  await comment(page).fill("油性ペン");
  // コメントの欄が広がる動きの間は地図の高さが変わるので、止まってから測る
  let before = 0;
  await expect(async () => {
    const height = (await map(page).boundingBox())?.height ?? 0;
    await page.waitForTimeout(100);
    expect((await map(page).boundingBox())?.height).toBe(height);
    before = height;
  }).toPass();
  await page.setViewportSize({ width: 390, height: 500 });
  await expect(page.getByRole("button", { name: "かいけつして" })).toBeInViewport();
  await expect.poll(async () => (await map(page).boundingBox())?.height).toBe(before);
});
