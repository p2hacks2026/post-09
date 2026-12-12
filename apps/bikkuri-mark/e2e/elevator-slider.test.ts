import { expect, test, type Page } from "@playwright/test";

const storyURL = "/storybook/iframe.html?id=ui-elevatorslider--default&viewMode=story";
const floorButton = (page: Page, label: string) =>
  page.getByRole("group", { name: "階" }).getByRole("button", { name: label, exact: true });

// 表示中の棟のかごだけに data-doors を付ける
test("階を変えると、かごは扉を閉じて動き、着いたら扉を開ける", async ({ page }) => {
  await page.goto(storyURL);
  const car = page.locator("[data-doors]");
  await expect(car).toHaveAttribute("data-doors", "open");
  await floorButton(page, "2").click();
  await expect(car).toHaveAttribute("data-doors", "closed");
  await expect(car).toHaveAttribute("data-doors", "open");
});
