import { expect, test } from "@playwright/test";

const pages = [
  {
    kind: "mark-already-registered",
    title: "このシールは登録済みです！",
    description: "書いていただいた内容は、保存できませんでした",
  },
  {
    kind: "invalid-mark-id",
    title: "このシールは使えません！",
    description: "シールに書き込まれた情報が正しくないため、登録できません",
  },
  {
    kind: "unavailable",
    title: "読み込めませんでした！",
    description: "時間をおいて、もう一度開いてください",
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
  await expect(page.getByRole("heading", { level: 1, name: "読み込めませんでした！" })).toBeVisible();
  await expect(page.getByText("時間をおいて、もう一度開いてください")).toBeVisible();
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
