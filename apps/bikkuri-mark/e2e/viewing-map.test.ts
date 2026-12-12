import { expect, test, type Locator, type Page } from "@playwright/test";

// 閲覧画面はスマートフォンで使う。地図が狭いほど、開いたマーカーが地図からはみ出しやすい
test.use({ viewport: { width: 390, height: 844 } });

const storyURL = "/storybook/iframe.html?id=ui-viewingmap--default&viewMode=story";

const marker = (page: Page, name: string) => page.getByRole("button", { name });
const pen = (page: Page) => page.getByText("油性ペンが置きっぱなしで、キャップが外れている");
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

// 部屋名はフォントが届いてから描く。その描画が操作と重なると、遅い環境では動きが遅れるので、描き終わるのを待つ
async function waitForRoomNames(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.locator("html").evaluate((html) => {
    const view = html.ownerDocument.defaultView;
    return new Promise((resolve) => view.requestAnimationFrame(() => view.requestAnimationFrame(resolve)));
  });
}

test("表示中の階のびっくりだけを地図に置く", async ({ page }) => {
  await page.goto(storyURL);
  await expect(page.getByRole("button", { name: /びっくり$/ })).toHaveCount(3);
  await floorButton(page, "2").click();
  await expect(page.getByRole("button", { name: /びっくり$/ })).toHaveCount(1);
});

test("マーカーをタップすると開き、もう一度タップすると閉じる", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないびっくり").first().click();
  await expect(pen(page)).toBeVisible();
  await pen(page).click();
  await expect(pen(page)).toBeHidden();
});

test("別のマーカーを開くと、開いていたマーカーは閉じる", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないびっくり").first().click();
  await expect(pen(page)).toBeVisible();
  await marker(page, "紛らわしいびっくり").click();
  await expect(door(page)).toBeVisible();
  await expect(pen(page)).toBeHidden();
});

test("階を切り替えると、開いていたマーカーは閉じる", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないびっくり").first().click();
  await expect(pen(page)).toBeVisible();
  await floorButton(page, "2").click();
  await floorButton(page, "1").click();
  await expect(pen(page)).toBeHidden();
});

// 開いたマーカーが地図からはみ出すと、コメントの一部が切れて読めない
test("地図の端のマーカーを開いても、140 字のコメントが地図の中にすべて見える", async ({ page }) => {
  await page.goto(storyURL);
  await marker(page, "危ないびっくり").last().click();
  await expectInsideMap(page, page.getByText(/^床がいつも水で濡れていて/));
});

// 閲覧画面は ?mark=<ID> で開いたびっくりを初期表示で開くので、最初から開いているときも地図に収める
test("初期表示で開いているマーカーのコメントが、地図の中にすべて見える", async ({ page }) => {
  await page.goto(`${storyURL}&args=openId:pen`);
  await expectInsideMap(page, pen(page));
});

// 地図を動かす量は、開いたあとの四角の高さから決める。高さを見誤ると、四角が地図からはみ出すか、地図を動かしすぎる。
// 図面の上端で、はみ出さない長さ（70 字）と、140 字よりはみ出す量の少ない長さ（120 字）を開いて確かめる
for (const [length, opening] of [[70, "プロジェクターの映像が"], [120, "自動ドアが反応する"]] as const) {
  test(`図面の上端で ${length} 字のマーカーを開くと、四角が地図に収まり、地図を動かしすぎない`, async ({ page }) => {
    await page.goto("/storybook/iframe.html?id=ui-viewingmap--top-edge&viewMode=story");
    const comment = page.getByText(new RegExp(`^${opening}`));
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

// 図面が地図の高さいっぱいに収まる横向きの画面では、図面の上端のびっくりが、閉じたままでも地図の上にはみ出しやすい
test("横向きの画面でも、図面の上端に置いた閉じたマーカーは、地図の中にすべて見える", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/storybook/iframe.html?id=ui-viewingmap--top-edge&viewMode=story");
  const mapBox = await page.getByRole("region", { name: "Map" }).boundingBox();
  const markers = page.getByRole("button", { name: /びっくり$/ });
  await expect(markers).toHaveCount(2);
  await expect(async () => {
    for (const box of await Promise.all((await markers.all()).map((m) => m.boundingBox()))) {
      if (!box || !mapBox) throw new Error("見つからない");
      expect(box.y).toBeGreaterThanOrEqual(mapBox.y);
    }
  }).toPass({ timeout: 3000 });
});

// 同じ棟の中で階を切り替えるたびに地図の位置や縮尺が変わると、どの階のどこを見ているかを見失う。
// 研究棟の R6 と RF は図面の範囲が違うので、階ごとの範囲に収めると地図が動く
test("同じ棟の中で階を切り替えても地図は動かず、同じ座標のびっくりは同じ場所に表示する", async ({ page }) => {
  await page.goto("/storybook/iframe.html?id=ui-viewingmap--top-edge&viewMode=story");
  await floorButton(page, "R6").click();
  const marker = page.getByRole("button", { name: "紛らわしいびっくり" });
  await expect(marker).toBeVisible();
  // 棟を切り替えると地図は 300ms かけて動くので、動き終わるのを待ってから測る
  await page.waitForTimeout(500);
  const before = await marker.boundingBox();
  await floorButton(page, "RF").click();
  await page.waitForTimeout(500);
  const after = await marker.boundingBox();
  expect(after?.x).toBeCloseTo(before?.x ?? 0, 0);
  expect(after?.y).toBeCloseTo(before?.y ?? 0, 0);
});

// 地図の全体を画面に収めると、部屋や廊下が小さすぎて見えない（#44）
const markerDistance = async (page: Page) => {
  const [a, b] = await Promise.all([marker(page, "危ないびっくり").first().boundingBox(), marker(page, "紛らわしいびっくり").boundingBox()]);
  if (!a || !b) throw new Error("見つからない");
  return Math.hypot(a.x - b.x, a.y - b.y);
};
const mapCenter = async (page: Page) => {
  const box = await page.getByRole("region", { name: "Map" }).boundingBox();
  if (!box) throw new Error("見つからない");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("ホイールで地図を拡大できる", async ({ page }) => {
  await page.goto(storyURL);
  await expect(marker(page, "紛らわしいびっくり")).toBeVisible();
  const before = await markerDistance(page);
  const center = await mapCenter(page);
  await page.mouse.move(center.x, center.y);
  await page.mouse.wheel(0, -500);
  await expect(async () => expect(await markerDistance(page)).toBeGreaterThan(before * 1.5)).toPass({ timeout: 3000 });
});

test("ドラッグで地図を動かせる", async ({ page }) => {
  await page.goto(storyURL);
  const door = marker(page, "紛らわしいびっくり");
  await expect(door).toBeVisible();
  await waitForRoomNames(page);
  const before = await door.boundingBox();
  const center = await mapCenter(page);
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x - 60, center.y - 40, { steps: 5 });
  await page.mouse.up();
  const after = await door.boundingBox();
  if (!before || !after) throw new Error("見つからない");
  // ドラッグは押した位置から数 px 動いてから始まるので、その分だけずれる
  expect(Math.abs(after.x - (before.x - 60))).toBeLessThan(5);
  expect(Math.abs(after.y - (before.y - 40))).toBeLessThan(5);
});

// 際限なく縮小できると、図面が点になって見失う
test("棟の全体が収まる縮尺より小さくは縮小できない", async ({ page }) => {
  await page.goto(storyURL);
  await expect(marker(page, "紛らわしいびっくり")).toBeVisible();
  const before = await markerDistance(page);
  const center = await mapCenter(page);
  await page.mouse.move(center.x, center.y);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(500);
  expect(await markerDistance(page)).toBeCloseTo(before, 0);
});

// 階を選んでからの、地図とスライダーの変化を起きた順に記録する
// e2e は DOM の型を読まない設定で型検査されるので、document と MutationObserver は html 要素からたどる
async function recordFloorChange(page: Page, label: string) {
  return page.locator("html").evaluate(
    (html, label) =>
      new Promise<string[]>((resolve, reject) => {
        const root = html.ownerDocument;
        const map = root.querySelector("[data-floor-phase]");
        const slider = root.querySelector('[role="group"][aria-label="階"]');
        if (!map || !slider) return reject(new Error("地図か階のスライダーがない"));
        const seen: string[] = [];
        new root.defaultView.MutationObserver((records: { target: unknown }[]) => {
          for (const { target } of records) {
            const entry = target === map ? `地図 ${map.dataset.floorPhase} ${map.dataset.shownFloor}` : `かご ${slider.dataset.door} ${slider.dataset.carFloor}`;
            if (seen.at(-1) !== entry) seen.push(entry);
          }
        }).observe(root, { subtree: true, attributes: true, attributeFilter: ["data-floor-phase", "data-shown-floor", "data-door", "data-car-floor"] });
        [...slider.querySelectorAll("button")].find((b) => b.textContent === label)?.click();
        setTimeout(() => resolve(seen), 1500);
      }),
    label,
  );
}

// 選んだ瞬間に地図が切り替わると、まだ動いているエレベーターと、表示している階が食い違う（#53）
test("階を選ぶと、かごが動いている間に元の階が消え、行き先の階が現れる", async ({ page }) => {
  await page.goto(storyURL);
  await expect(marker(page, "紛らわしいびっくり")).toBeVisible();
  await waitForRoomNames(page);
  const seen = await recordFloorChange(page, "2");
  expect(seen.filter((entry) => entry.startsWith("地図"))).toEqual(["地図 out 1", "地図 in 2", "地図 idle 2"]);
  expect(seen.indexOf("かご closed 2")).toBeGreaterThanOrEqual(0);
  expect(seen.indexOf("地図 in 2")).toBeGreaterThan(seen.indexOf("かご closed 2"));
  expect(seen.indexOf("かご open 2")).toBeGreaterThan(seen.indexOf("地図 in 2"));
});

test("元の階が消えている途中で選び直すと、先に選んだ階を出さずに、選び直した階を出す", async ({ page }) => {
  await page.goto(storyURL);
  await expect(marker(page, "紛らわしいびっくり")).toBeVisible();
  await waitForRoomNames(page);
  const seen = await page.locator("html").evaluate(
    (html) =>
      new Promise<string[]>((resolve, reject) => {
        const root = html.ownerDocument;
        const map = root.querySelector("[data-floor-phase]");
        if (!map) return reject(new Error("地図がない"));
        const select = (label: string) => [...root.querySelectorAll('[role="group"][aria-label="階"] button')].find((b) => b.textContent === label)?.click();
        const seen: string[] = [];
        new root.defaultView.MutationObserver(() => {
          seen.push(`${map.dataset.floorPhase} ${map.dataset.shownFloor}`);
          if (seen.length === 1) select("3");
        }).observe(map, { attributes: true, attributeFilter: ["data-floor-phase", "data-shown-floor"] });
        select("2");
        setTimeout(() => resolve(seen), 2000);
      }),
  );
  expect(seen).toEqual(["out 1", "in 3", "idle 3"]);
});

test.describe("動きを減らす設定のとき", () => {
  test.use({ reducedMotion: "reduce" });

  test("階を選ぶと、地図がすぐ行き先の階に切り替わる", async ({ page }) => {
    await page.goto(storyURL);
    await expect(marker(page, "紛らわしいびっくり")).toBeVisible();
    const seen = await recordFloorChange(page, "2");
    expect(seen.filter((entry) => entry.startsWith("地図"))).toEqual(["地図 idle 2"]);
  });
});
