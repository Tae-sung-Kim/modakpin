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
