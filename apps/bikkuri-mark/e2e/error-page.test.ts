import { expect, test } from "@playwright/test";

const pages = [
  {
    kind: "mark-already-registered",
    title: "このシールはもう登録済み！",
    description: "書いたびっくりは、保存できていません",
  },
  {
    kind: "invalid-mark-id",
    title: "このシールは使えないみたい！",
    description: "シールの情報をうまく読めません",
  },
  {
    kind: "unavailable",
    title: "うまく読み込めません！",
    description: "少し待って、もう一度開いてみてください",
  },
];

for (const { kind, title, description } of pages) {
  test(`/errors/${kind} は、その種類の見出しと説明を表示する`, async ({ page }) => {
    await page.goto(`/errors/${kind}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText(description)).toBeVisible();
  });
}

test("表にない種類では、unavailable と同じ見出しと説明を表示する", async ({ page }) => {
  await page.goto("/errors/unknown");
  await expect(page.getByRole("heading", { level: 1, name: "うまく読み込めません！" })).toBeVisible();
  await expect(page.getByText("少し待って、もう一度開いてみてください")).toBeVisible();
});

test("存在しない URL では、ページが見つからないことを伝える", async ({ page }) => {
  await page.goto("/nai");
  await expect(page.getByRole("heading", { level: 1, name: "ページが見つかりません！" })).toBeVisible();
  await expect(page.getByRole("link", { name: "トップページへ" })).toBeVisible();
});

test("「トップページへ」を押すと、トップページに移る", async ({ page }) => {
  await page.goto("/errors/unavailable");
  await page.getByRole("link", { name: "トップページへ" }).click();
  await expect(page).toHaveURL("/");
});

test("「トップページへ」を押すと、文言を消し、400ms の動きが終わってから移る", async ({ page }) => {
  await page.clock.install();
  await page.goto("/errors/unavailable");
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await page.getByRole("link", { name: "トップページへ" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "うまく読み込めません！" })).toBeHidden();
  await expect(page).toHaveURL("/errors/unavailable");
  await page.clock.runFor(400);
  await expect(page).toHaveURL("/");
});
