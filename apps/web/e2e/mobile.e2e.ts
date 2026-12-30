import type { Page } from "@playwright/test";
import { clickTopPin, expect, test } from "./fixtures.ts";

test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

/** 44px보다 작은 버튼, 버튼 모양 링크, 입력창 */
const smallTargets = (page: Page) =>
  page.locator("button:visible, a.min-h-11:visible, input:visible").evaluateAll((elements) =>
    elements
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width < 44 || box.height < 44)
      .map(({ element }) => element.getAttribute("aria-label") ?? element.textContent),
  );

// 휴대폰에서는 내용이 넘치면 innerWidth도 같이 커지므로 정해 둔 화면 폭과 비교한다
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test("360px에서 버튼은 44px 이상이고 가로로 넘치지 않는다", async ({ page }) => {
  await page.goto("/");
  await clickTopPin(page);
  await expect(page.getByRole("link", { name: "자세히 보기" })).toBeVisible();
  expect(await smallTargets(page)).toEqual([]);
  expect(await pageWidth(page)).toBe(360);
});

test("한 화면에 지도와 출처가 모두 들어온다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("한국관광공사 고캠핑")).toBeInViewport({ ratio: 1 });
});
