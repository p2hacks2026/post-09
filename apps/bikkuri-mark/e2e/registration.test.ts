import { expect, test, type Locator, type Page } from "@playwright/test";

// テストごとに新しい ID で開き、前の実行で手元の D1 に登録したシールとぶつからないようにする
const MARK_ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
const newMarkId = () => Array.from({ length: 12 }, () => MARK_ID_ALPHABET[Math.floor(Math.random() * MARK_ID_ALPHABET.length)]).join("");
let id = "";
let registerURL = "";
test.beforeEach(() => {
  id = newMarkId();
  registerURL = `/register/${id}`;
});

const steps = (page: Page, completed: number) =>
  page.getByRole("status").filter({ hasText: `3 ステップ中 ${completed} ステップ完了` });

// MapLibre は地図の canvas に role="region" と名前 "Map" を付ける
const map = (page: Page) => page.getByRole("region", { name: "Map" });
const comment = (page: Page) => page.getByRole("textbox", { name: "コメント" });

// 開始の画面のボタンを押して、エリアの画面まで進める
async function openAreaScreen(page: Page) {
  await page.goto(registerURL);
  await page.getByRole("button", { name: "登録をはじめる" }).click();
  await expect(page.getByText("大体の場所をタップすると、ズームします")).toBeVisible();
}

// 拡大の動きの途中のタップは受け付けないので、「！」が置かれるまでタップし直す
async function selectAreaAndPlace(page: Page) {
  await map(page).click();
  await expect(steps(page, 1)).toBeVisible();
  await expect(async () => {
    await map(page).click();
    await expect(page.getByRole("img", { name: "置いたびっくり" })).toBeVisible({ timeout: 500 });
  }).toPass();
}

test("開くと開始の画面を表示し、「登録をはじめる」を押すとエリアの画面に移る", async ({ page }) => {
  await page.goto(registerURL);
  await expect(page.getByRole("heading", { level: 1, name: "びっくりを登録しよう！" })).toBeVisible();
  await expect(page.getByText("シールを貼った場所と、気づいたことを教えてください")).toBeVisible();
  await expect(map(page)).toBeHidden();
  await page.getByRole("button", { name: "登録をはじめる" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "登録モード" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "びっくりを登録しよう！" })).toBeHidden();
  await expect(map(page)).toBeVisible();
  await expect(steps(page, 0)).toBeAttached();
  await expect(page).toHaveURL(registerURL);
});

test("ステップごとに画面が切り替わり、びっくりボタンを押すと閲覧画面に遷移する", async ({ page }) => {
  await openAreaScreen(page);
  await expect(page.getByText("大体の場所をタップすると、ズームします")).toBeVisible();
  await map(page).click();
  await expect(page.getByText("タッチでピンを指します")).toBeVisible();
  await expect(comment(page)).toBeHidden();
  await expect(async () => {
    await map(page).click();
    await expect(page.getByRole("img", { name: "置いたびっくり" })).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(comment(page)).toBeVisible();
  await expect(page.getByText("タッチでピンを指します")).toBeHidden();
  await expect(page.getByRole("group", { name: "階" })).toBeHidden();
  // コメントを書く画面と、種類を選ぶ画面は分かれていて、書き始めると種類を選ぶ画面に移る
  await expect(page.getByText("どんなびっくり？")).toBeVisible();
  await expect(page.getByText("140字でつぶやいてください")).toBeVisible();
  await expect(kindButton(page)).toBeHidden();
  await comment(page).fill(`ホワイトボードの横に油性ペン ${id}`);
  await expect(page.getByText("どのタイプ？")).toBeVisible();
  await expect(page.getByText("どんなびっくり？")).toBeHidden();
  await expect(steps(page, 3)).toBeVisible();
  await expect(page.getByRole("button", { name: "使えない！" })).toBeVisible();
  await expect(page.getByRole("button", { name: "紛らわしい！" })).toBeVisible();
  await page.getByRole("button", { name: "危ない！" }).click();
  await expect(page).toHaveURL(`/?mark=${id}`);
  // 登録した直後は、事務局に届くことを伝えるトーストを出してから、通常の閲覧画面に切り替える
  await expect(page.getByText("事務局にお届けします！")).toBeVisible();
  await expect(page.getByText("事務局にお届けします！")).toBeHidden();
  // 手元の D1 にはほかのテストで登録したシールも残るので、開いているマーカーに絞り、コメントには ID を含めて区別する
  await expect(page.getByRole("button", { name: "危ないびっくり", expanded: true })).toBeVisible();
  await expect(page.getByText(`ホワイトボードの横に油性ペン ${id}`)).toBeVisible();
});

test("戻ると、エリアと「！」を消してエリアの画面に戻り、コメントは残す", async ({ page }) => {
  await openAreaScreen(page);
  await selectAreaAndPlace(page);
  await comment(page).fill("油性ペン");
  await page.getByRole("button", { name: "戻る" }).click();
  await expect(page.getByText("大体の場所をタップすると、ズームします")).toBeVisible();
  await expect(steps(page, 0)).toBeVisible();
  await expect(page.getByRole("img", { name: "置いたびっくり" })).toHaveCount(0);
  await selectAreaAndPlace(page);
  await expect(comment(page)).toHaveValue("油性ペン");
});

// 切り替わる前の図面を見てタップした位置が、選んだ階の位置として扱われないようにする（#53）
test("階を選んでから地図が切り替わるまでは、地図のタップを受け付けない", async ({ page }) => {
  await openAreaScreen(page);
  // 初めの表示の動きが終わるのを待つ。動いている間のタップは、もともと受け付けない
  await page.waitForTimeout(1000);
  const box = await map(page).boundingBox();
  if (!box) throw new Error("地図が見つからない");
  await page.getByRole("group", { name: "階" }).getByRole("button", { name: "3", exact: true }).click();
  await page.mouse.click(box.x + box.width / 3, box.y + box.height / 2);
  await page.waitForTimeout(1500);
  await expect(steps(page, 0)).toBeVisible();
  await page.mouse.click(box.x + box.width / 3, box.y + box.height / 2);
  await expect(steps(page, 1)).toBeVisible();
});

test("ピンの画面では、階のスライダーを出さない", async ({ page }) => {
  await openAreaScreen(page);
  await expect(page.getByRole("group", { name: "階" })).toBeVisible();
  await map(page).click();
  await expect(page.getByText("タッチでピンを指します")).toBeVisible();
  await expect(page.getByRole("group", { name: "階" })).toBeHidden();
});

// ソフトウェアキーボードが開くとレイアウトごと縮めるブラウザ（Android の Firefox など）を、表示領域の高さを縮めて再現する
test("キーボードが開くと、地図を縮めずに画面全体を押し上げて、びっくりボタンを見せる", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openAreaScreen(page);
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
  await expect(page.getByRole("button", { name: "紛らわしい！" })).toBeInViewport();
  await expect.poll(async () => (await map(page).boundingBox())?.height).toBe(before);
});

test("ID が形式に合わないと、/errors/invalid-mark-id に移る", async ({ page }) => {
  await page.goto("/register/demo");
  await expect(page).toHaveURL("/errors/invalid-mark-id");
});

async function fillUntilComment(page: Page) {
  await openAreaScreen(page);
  await selectAreaAndPlace(page);
  await comment(page).fill("油性ペン");
}

const kindButton = (page: Page) => page.getByRole("button", { name: "危ない！" });

async function settledBox(locator: Locator) {
  let previous = await locator.boundingBox();
  await expect
    .poll(async () => {
      // 同じフレームの中で続けて測ると、動いている途中でも同じ値になるので、間を空けてから測る
      await locator.page().waitForTimeout(100);
      const current = await locator.boundingBox();
      const settled = JSON.stringify(current) === JSON.stringify(previous);
      previous = current;
      return settled;
    })
    .toBe(true);
  return previous;
}

test("送信中は、種類のボタンを押せない", async ({ page }) => {
  await fillUntilComment(page);
  let respond = () => {};
  await page.route("**/api/v1/marks", (route) => new Promise<void>((resolve) => (respond = () => void route.continue().then(resolve))));
  await kindButton(page).click();
  await expect(kindButton(page)).toBeDisabled();
  await expect(page.getByRole("button", { name: "紛らわしい！" })).toBeDisabled();
  respond();
  await expect(page).toHaveURL(`/?mark=${id}`);
});

// 登録した場所を見失わないよう、登録画面から閲覧画面へ、登録したびっくりを途切れずに見せる
test("登録した直後は、一覧を取得する前でも、登録したびっくりを表示する", async ({ page }) => {
  // 一覧の取得には応答しない
  await page.route("**/api/v1/marks", (route) => (route.request().method() === "POST" ? route.fulfill({ status: 201, json: {} }) : undefined));
  await fillUntilComment(page);
  await kindButton(page).click();
  await expect(page).toHaveURL(`/?mark=${id}`);
  await expect(page.getByRole("button", { name: "危ないびっくり" })).toBeVisible();
});

test("同じ ID のシールが登録済みなら、/errors/mark-already-registered に移り、戻っても登録画面に戻らない", async ({ page }) => {
  const res = await page.request.post("/api/v1/marks", {
    data: { id, floor: "1", position: [0.0001, 0.0001], kind: "abunai", comment: "先に登録したびっくり" },
  });
  expect(res.status()).toBe(201);
  await fillUntilComment(page);
  await kindButton(page).click();
  await expect(page).toHaveURL("/errors/mark-already-registered");
  await page.goBack();
  await expect(page).not.toHaveURL(registerURL);
});

test("通信に失敗したら、ボタンの位置を変えずにメッセージを出し、入力を残して送り直せる", async ({ page }) => {
  await fillUntilComment(page);
  await page.route("**/api/v1/marks", (route) => route.abort());
  // コメントの画面を開く動きの途中で測ると、そのあとの動きをメッセージによるずれと取り違えるので、止まってから測る
  const before = await settledBox(kindButton(page));
  const mapBefore = await settledBox(map(page));
  await kindButton(page).click();
  await expect(page.getByRole("alert").getByText("送信失敗！電波を確かめて押してください", { exact: true })).toBeVisible();
  expect(await kindButton(page).boundingBox()).toEqual(before);
  expect(await map(page).boundingBox()).toEqual(mapBefore);
  await expect(comment(page)).toHaveValue("油性ペン");
  await page.unroute("**/api/v1/marks");
  await kindButton(page).click();
  await expect(page).toHaveURL(`/?mark=${id}`);
});

test("409 以外のエラーなら、保存に失敗したメッセージを出す", async ({ page }) => {
  await fillUntilComment(page);
  await page.route("**/api/v1/marks", (route) =>
    route.fulfill({ status: 500, contentType: "application/problem+json", json: { type: "about:blank", title: "Internal Server Error", status: 500 } }),
  );
  await kindButton(page).click();
  await expect(page.getByRole("alert").getByText("保存失敗！少し時間をあけて押してください", { exact: true })).toBeVisible();
  await expect(kindButton(page)).toBeEnabled();
});

// 1 行に収まらない文字は省略されて読めなくなるので、狭い画面でも省略されないことを確かめる
test("幅 360px の画面でも、通信と保存の失敗のメッセージを省略せずに 1 行で表示する", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await fillUntilComment(page);
  const message = page.getByRole("alert").locator("span").last();
  const isTruncated = () => message.evaluate((el) => el.scrollWidth > el.clientWidth);
  await page.route("**/api/v1/marks", (route) => route.abort());
  await kindButton(page).click();
  await expect(page.getByRole("alert").getByText("送信失敗！電波を確かめて押してください", { exact: true })).toBeVisible();
  expect(await isTruncated()).toBe(false);
  await page.unroute("**/api/v1/marks");
  await page.route("**/api/v1/marks", (route) =>
    route.fulfill({ status: 500, contentType: "application/problem+json", json: { type: "about:blank", title: "Internal Server Error", status: 500 } }),
  );
  await kindButton(page).click();
  await expect(page.getByRole("alert").getByText("保存失敗！少し時間をあけて押してください", { exact: true })).toBeVisible();
  expect(await isTruncated()).toBe(false);
});
