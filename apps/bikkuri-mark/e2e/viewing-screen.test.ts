import { expect, test, type Page } from "@playwright/test";

// 閲覧画面はスマートフォンで使う
test.use({ viewport: { width: 390, height: 844 } });

// 地図の座標は、図面の座標（メートル）を経度と緯度にしたもの（src/features/floor-map/floors.ts の toLngLat）
const EARTH_RADIUS = 6378137;
const at = (x: number, y: number) => [x, y].map((m) => (m / EARTH_RADIUS) * (180 / Math.PI));

// GET /api/v1/marks は、この一覧を返すようにする。1 階には危ないの pen と、紛らわしいの door がある
const marks = [
  { id: "pen", floor: "1", position: at(35, 16), kind: "abunai", comment: "油性ペンが置きっぱなしで、キャップが外れている" },
  { id: "door", floor: "1", position: at(78, 4), kind: "magirawashii", comment: "ドアが重くて開けにくい" },
  { id: "stairs", floor: "2", position: at(59, 20), kind: "magirawashii", comment: "照明が暗くて、夜は足元がほとんど見えない" },
  { id: "shelf", floor: "6", position: at(180, 20), kind: "abunai", comment: "棚の上の段ボールが今にも落ちそう" },
  { id: "exit", floor: "R", position: at(165, 20), kind: "magirawashii", comment: "非常口の案内の明かりが消えている" },
];

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/marks", (route) => route.fulfill({ json: { marks } }));
});

const floorButton = (page: Page, label: string) =>
  page.getByRole("group", { name: "階" }).getByRole("button", { name: label, exact: true });
const marker = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const markers = (page: Page) => page.getByRole("button", { name: /びっくり$/ });
const pen = (page: Page) => page.getByText("油性ペンが置きっぱなしで、キャップが外れている");
// e2e は DOM の型を読まない設定で型検査されるので、history には要素からたどる
const historyLength = (page: Page) => page.locator("html").evaluate((el) => el.ownerDocument.defaultView?.history.length);

test("mark で指定したシールの階を表示し、そのマーカーを開いておく", async ({ page }) => {
  await page.goto("/?mark=shelf");
  await expect(floorButton(page, "R6")).toHaveAttribute("aria-pressed", "true");
  await expect(marker(page, "危ないびっくり")).toHaveAttribute("aria-expanded", "true");
});

for (const url of ["/", "/?mark=unknown"]) {
  test(`${url} では本部棟の 1 階を表示し、どのマーカーも開かない`, async ({ page }) => {
    await page.goto(url);
    await expect(floorButton(page, "1")).toHaveAttribute("aria-pressed", "true");
    await expect(markers(page)).toHaveCount(2);
    for (const m of await markers(page).all()) await expect(m).toHaveAttribute("aria-expanded", "false");
  });
}

test("マーカーを開くと URL を /?mark=<ID> に、閉じると / に置き換え、履歴は増やさない", async ({ page }) => {
  await page.goto("/");
  const length = await historyLength(page);
  await marker(page, "危ないびっくり").click();
  await expect(page).toHaveURL("/?mark=pen");
  await pen(page).click();
  await expect(pen(page)).toBeHidden();
  await expect(page).toHaveURL("/");
  expect(await historyLength(page)).toBe(length);
});

test("階を切り替えると、開いていたマーカーを閉じて URL を / にする", async ({ page }) => {
  await page.goto("/?mark=pen");
  await expect(pen(page)).toBeVisible();
  await floorButton(page, "2").click();
  await expect(page).toHaveURL("/");
  await floorButton(page, "1").click();
  await expect(pen(page)).toBeHidden();
});

const filter = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("最初はすべての種類を表示する", async ({ page }) => {
  await page.goto("/");
  await expect(filter(page, "危ない")).toHaveAttribute("aria-pressed", "true");
  await expect(filter(page, "紛らわしい")).toHaveAttribute("aria-pressed", "true");
  await expect(marker(page, "危ないびっくり")).toBeVisible();
  await expect(marker(page, "紛らわしいびっくり")).toBeVisible();
});

test("絞り込みのボタンに、表示中の階のシールの数を出し、階を切り替えると数も変わる", async ({ page }) => {
  await page.goto("/");
  await expect(filter(page, "危ない")).toHaveAccessibleDescription("1 件");
  await expect(filter(page, "紛らわしい")).toHaveAccessibleDescription("1 件");
  await floorButton(page, "2").click();
  await expect(filter(page, "危ない")).toHaveAccessibleDescription("0 件");
  await expect(filter(page, "紛らわしい")).toHaveAccessibleDescription("1 件");
});

// 件数だけが先に変わると、地図に出ているマーカーの数と食い違う（#53）
test("階を選んでも、地図が切り替わるまでは、件数を元の階のままにする", async ({ page }) => {
  await page.goto("/");
  await expect(filter(page, "危ない")).toHaveAccessibleDescription("1 件");
  const shown = await filter(page, "危ない").evaluate(async (button) => {
    const root = button.ownerDocument;
    const before = button.textContent;
    const floor2 = [...root.querySelectorAll('[role="group"][aria-label="階"] button')].find((b) => b.textContent === "2");
    floor2?.click();
    await new Promise((resolve) => root.defaultView.requestAnimationFrame(resolve));
    return { before, after: button.textContent, selected: floor2?.getAttribute("aria-pressed") };
  });
  expect(shown.selected).toBe("true");
  expect(shown.after).toBe(shown.before);
  await expect(filter(page, "危ない")).toHaveAccessibleDescription("0 件");
});

// 一覧が届いてから初期表示の階に切り替わるまでの間に、指定していないシールが見えないようにする
test("mark のシールが 1 階以外にあるとき、1 階のマーカーと件数を出さずに、その階に切り替える", async ({ page }) => {
  let respond = () => {};
  const gate = new Promise<void>((resolve) => (respond = resolve));
  await page.route("**/api/v1/marks", async (route) => {
    await gate;
    await route.fulfill({ json: { marks } });
  });
  await page.goto("/?mark=stairs");
  await expect(page.getByRole("region", { name: "Map" })).toBeVisible();
  const seen = page.locator("html").evaluate(
    (html) =>
      new Promise<string[]>((resolve) => {
        const root = html.ownerDocument;
        const labels = new Set<string>();
        new root.defaultView.MutationObserver(() => {
          const floor = root.querySelector("[data-shown-floor]")?.dataset.shownFloor;
          for (const el of root.querySelectorAll('[aria-label$="びっくり"]')) labels.add(`${floor} 階 ${el.getAttribute("aria-label")}`);
          for (const el of root.querySelectorAll("button[aria-describedby]")) if (floor === "1" && /[1-9] 件/.test(el.textContent)) labels.add(`1 階 件数 ${el.textContent}`);
        }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
        setTimeout(() => resolve([...labels]), 2000);
      }),
  );
  respond();
  expect(await seen).toEqual(["2 階 紛らわしいびっくり"]);
  await expect(page.getByText("照明が暗くて、夜は足元がほとんど見えない")).toBeVisible();
});

// マーカーは階が切り替わってから置かれる。地図の初期化のときに収めるだけでは、はみ出したままになる
test("初期表示の階が別の棟でも、開いたマーカーのコメントが地図の中にすべて見える", async ({ page }) => {
  // 地図の初期化が済んでから、一覧が届くようにする
  await page.route("**/api/v1/marks", async (route) => {
    await page.waitForTimeout(2500);
    await route.fulfill({ json: { marks: [{ ...marks[3], position: at(152, 20) }] } });
  });
  await page.goto("/?mark=shelf");
  const comment = page.getByText("棚の上の段ボールが今にも落ちそう");
  await expect(comment).toBeVisible();
  await expect(async () => {
    const box = await comment.locator("../..").boundingBox();
    const map = await page.getByRole("region", { name: "Map" }).boundingBox();
    if (!box || !map) throw new Error("見つからない");
    expect(box.x).toBeGreaterThanOrEqual(map.x);
    expect(box.x + box.width).toBeLessThanOrEqual(map.x + map.width);
  }).toPass({ timeout: 3000 });
});

// 登録した直後の導入は、登録画面から移ってきたときだけ。タグをかざして開いたときは、URL が同じでも出さない
test("登録せずに /?mark=<ID> を開いたときは、導入のトーストを出さずに、すぐマーカーを開く", async ({ page }) => {
  await page.goto("/?mark=pen");
  await expect(pen(page)).toBeVisible();
  await expect(page.getByText("事務局にお届けします！")).toBeHidden();
});

test("絞り込みのボタンを押すと、その種類のマーカーを隠し、もう一度押すと戻す", async ({ page }) => {
  await page.goto("/");
  await filter(page, "紛らわしい").click();
  await expect(marker(page, "紛らわしいびっくり")).toBeHidden();
  await expect(marker(page, "危ないびっくり")).toBeVisible();
  await filter(page, "紛らわしい").click();
  await expect(marker(page, "紛らわしいびっくり")).toBeVisible();
});

test("開いていたマーカーの種類を隠すと、そのマーカーを閉じて URL を / にする", async ({ page }) => {
  await page.goto("/?mark=pen");
  await expect(pen(page)).toBeVisible();
  await filter(page, "危ない").click();
  await expect(page).toHaveURL("/");
  await filter(page, "危ない").click();
  await expect(marker(page, "危ないびっくり")).toHaveAttribute("aria-expanded", "false");
});

test("開いたマーカーは、階のスライダーの下に描く", async ({ page }) => {
  await page.goto("/");
  await marker(page, "紛らわしいびっくり").click();
  await expect(page.getByText("ドアが重くて開けにくい")).toBeVisible();
  const box = await floorButton(page, "4").boundingBox();
  if (!box) throw new Error("階のボタンが見つからない");
  // ボタンの数字だけはマーカーより前に出るので、ボタンではなく、スライダーと四角の重なる順を比べる。重なっていなければ -1 になる
  const order = await page.locator("html").evaluate((el, [x, y]) => {
    // DOM の型を読まない設定なので、使うメソッドだけを型に書く
    const stack: { getAttribute(name: string): string | null; hasAttribute(name: string): boolean }[] =
      el.ownerDocument.elementsFromPoint(x, y);
    return {
      slider: stack.findIndex((e) => e.getAttribute("role") === "group"),
      pin: stack.findIndex((e) => e.hasAttribute("data-pin-body")),
    };
  }, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(order.pin === -1 || order.pin > order.slider).toBe(true);
});

test("開いたマーカーが階のスライダーにかかるときは、地図を動かしてスライダーの左に収める", async ({ page }) => {
  await page.goto("/");
  await marker(page, "紛らわしいびっくり").click();
  await expect(page.getByText("ドアが重くて開けにくい")).toBeVisible();
  const slider = await page.getByRole("group", { name: "階" }).boundingBox();
  const pin = page.locator("[data-pin-body]", { has: page.getByText("ドアが重くて開けにくい") });
  await expect.poll(async () => {
    const box = await pin.boundingBox();
    return box && slider ? box.x + box.width <= slider.x : false;
  }).toBe(true);
});

test("mark で開いたマーカーの四角は、コメントが収まる高さに広げる", async ({ page }) => {
  await page.goto("/?mark=pen");
  const comment = pen(page);
  await expect(comment).toBeVisible();
  const pin = page.locator("[data-pin-body]", { has: comment });
  await expect.poll(async () => {
    const [box, text] = await Promise.all([pin.boundingBox(), comment.boundingBox()]);
    return box && text ? box.height >= text.height : false;
  }).toBe(true);
});

test("シールの一覧を取得できないと、/errors/unavailable に移る", async ({ page }) => {
  await page.route("**/api/v1/marks", (route) =>
    route.fulfill({ status: 500, contentType: "application/problem+json", json: { type: "about:blank", title: "Internal Server Error", status: 500 } }),
  );
  await page.goto("/");
  await expect(page).toHaveURL("/errors/unavailable");
});
