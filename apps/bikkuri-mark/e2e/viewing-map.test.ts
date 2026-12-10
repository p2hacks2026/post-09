import { expect, test, type Locator, type Page } from "@playwright/test";

// 閲覧画面はスマートフォンで使う。地図が狭いほど、開いたマーカーが地図からはみ出しやすい
test.use({ viewport: { width: 390, height: 844 } });

const storyURL = "/storybook/iframe.html?id=ui-viewingmap--default&viewMode=story";

const marker = (page: Page, name: string) => page.getByRole("button", { name });
const pen = (page: Page) => page.getByText("ホワイトボードの横に油性ペンが置いてある");
const door = (page: Page) => page.getByText("ドアが重くて開けにくい");
// 開いたマーカーの四角が、枠の線も含めて地図の中にあることを確かめる。コメントの親は中身を並べる要素で、その親が四角
async function expectInsideMap(page: Page, comment: Locator) {
  const map = page.getByRole("region", { name: "Map" });
  await expect(async () => {
    const box = await comment.locator("../..").boundingBox();
    const mapBox = await map.boundingBox();
    if (!box || !mapBox) throw new Error("見つからない");
    expect(box.x).toBeGreaterThanOrEqual(mapBox.x);
    expect(box.y).toBeGreaterThanOrEqual(mapBox.y);
    expect(box.x + box.width).toBeLessThanOrEqual(mapBox.x + mapBox.width);
    expect(box.y + box.height).toBeLessThanOrEqual(mapBox.y + mapBox.height);
  }).toPass({ timeout: 5000 });
}
const floorButton = (page: Page, label: string) =>
  page.getByRole("group", { name: "階" }).getByRole("button", { name: label, exact: true });

test("表示中の階のびっくりだけを地図に置く", async ({ page }) => {
  await page.goto(storyURL);
  await expect(page.getByRole("button", { name: /のびっくり$/ })).toHaveCount(3);
  await floorButton(page, "2").click();
  await expect(page.getByRole("button", { name: /のびっくり$/ })).toHaveCount(1);
});

test("マーカーをタップすると開き、もう一度タップすると閉じる", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないよのびっくり").first().click();
  await expect(pen(page)).toBeVisible();
  await marker(page, "危ないよのびっくり").first().click();
  await expect(pen(page)).toBeHidden();
});

test("別のマーカーを開くと、開いていたマーカーは閉じる", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないよのびっくり").first().click();
  await expect(pen(page)).toBeVisible();
  await marker(page, "かいけつしてのびっくり").click();
  await expect(door(page)).toBeVisible();
  await expect(pen(page)).toBeHidden();
});

test("階を切り替えると、開いていたマーカーは閉じる", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないよのびっくり").first().click();
  await expect(pen(page)).toBeVisible();
  await floorButton(page, "2").click();
  await floorButton(page, "1").click();
  await expect(pen(page)).toBeHidden();
});

// 開いたマーカーが地図からはみ出すと、コメントの一部が切れて読めない
test("地図の端のマーカーを開いても、140 字のコメントが地図の中にすべて見える", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないよのびっくり").last().click();
  await expectInsideMap(page, page.getByText("あ".repeat(140)));
});

// 閲覧画面は ?mark=<ID> で開いたびっくりを初期表示で開くので、最初から開いているときも地図に収める
test("初期表示で開いているマーカーのコメントが、地図の中にすべて見える", async ({ page }) => {
  await page.goto(`${storyURL}&args=openId:pen`);
  await expectInsideMap(page, pen(page));
});

// 地図を動かす量は、開いたあとの四角の高さから決める。高さを見誤ると、四角が地図からはみ出すか、地図を動かしすぎる。
// 高さの違うコメントを図面の上端で開き、はみ出すものだけを、はみ出した分だけ動かすことを確かめる
for (const [length, char] of [[20, "う"], [70, "い"], [120, "え"], [140, "あ"]] as const) {
  test(`図面の上端で ${length} 字のマーカーを開くと、四角が地図に収まり、地図を動かしすぎない`, async ({ page }) => {
    await page.goto("/storybook/iframe.html?id=ui-viewingmap--top-edge&viewMode=story");
    const comment = page.getByText(char.repeat(length));
    // 同じ種類のマーカーが並ぶので、コメントを指すボタンで選ぶ
    const button = page.locator(`button[aria-controls="${await comment.getAttribute("id")}"]`);
    const bottomBefore = await bottomOf(button);
    await button.click();
    await expectInsideMap(page, comment);
    const map = page.getByRole("region", { name: "Map" });
    // 地図は 300ms かけて動くので、動き終わるまで測り直す
    await expect(async () => {
      const mapTop = (await map.boundingBox())?.y ?? 0;
      const boxTop = (await comment.locator("../..").boundingBox())?.y ?? 0;
      if (Math.abs((await bottomOf(button)) - bottomBefore) < 0.5) expect(boxTop - mapTop).toBeGreaterThanOrEqual(8);
      else expect(boxTop - mapTop).toBeCloseTo(8, 0);
    }).toPass({ timeout: 5000 });
  });
}

async function bottomOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("見つからない");
  return box.y + box.height;
}
