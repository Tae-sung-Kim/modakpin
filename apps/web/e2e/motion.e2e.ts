import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";

const sheetAnimation = (page: Page) =>
  page
    .getByRole("complementary", { name: "선택한 캠핑장" })
    .evaluate((el) => getComputedStyle(el).animationName);

test("정보 창이 올라오며 나타난다", async ({ page }) => {
  await page.goto("/?pick=444");
  expect(await sheetAnimation(page)).toBe("rise");
});

test("움직임 줄이기를 켜면 움직이지 않는다", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?pick=444");
  expect(await sheetAnimation(page)).toBe("none");
});

test("넓은 버튼은 가장자리를 천천히 눌러도 눌린다", async ({ page }) => {
  await page.goto("/?from=41610");
  await page.getByRole("button", { name: "출발지 1곳" }).click();
  const button = page.getByRole("button", { name: "다 골랐어요" });
  await button.click({ position: { x: 3, y: 20 }, delay: 150 });
  await expect(button).toBeHidden();
});
