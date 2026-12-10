import { expect, test } from "@playwright/test";

const pages = [
  {
    kind: "mark-already-registered",
    title: "このシール、もう登録ずみだった！",
    description: "書いてくれた内容は保存できなかったよ。ごめんね",
  },
  {
    kind: "invalid-mark-id",
    title: "あれ？このシールは使えないみたい",
    description: "シールに書き込まれた情報がおかしくて、登録できないよ",
  },
  {
    kind: "unavailable",
    title: "びっくり！読み込めなかった",
    description: "ちょっと時間をおいて、また開いてみてね",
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
  await expect(page.getByRole("heading", { level: 1, name: "びっくり！読み込めなかった" })).toBeVisible();
  await expect(page.getByText("ちょっと時間をおいて、また開いてみてね")).toBeVisible();
});

test("「トップページへ」を押すと、トップページに移る", async ({ page }) => {
  await page.goto("/errors/unavailable");
  await page.getByRole("link", { name: "トップページへ" }).click();
  await expect(page).toHaveURL("/");
});
