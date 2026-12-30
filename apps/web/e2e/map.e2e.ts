import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";

/** 지도 캔버스에 핀 색이 칠해진 픽셀 수 */
const pinPixels = (page: Page) =>
  page.locator("canvas").evaluateAll((canvases) => {
    let count = 0;
    for (const canvas of canvases as HTMLCanvasElement[]) {
      const data = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; data && i < data.length; i += 4) {
        const color = `${data[i]},${data[i + 1]},${data[i + 2]}`;
        if (color === "30,42,74" || color === "201,64,12") count++;
      }
    }
    return count;
  });

test("지도에 캠핑장을 그리고 목록은 한 번만 받는다", async ({ page }) => {
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/camps.json")) requests++;
  });
  await page.goto("/");
  await expect.poll(() => pinPixels(page)).toBeGreaterThan(100);
  await expect(page.getByRole("status")).toHaveText("캠핑장 5곳");
  expect(requests).toBe(1);
});

test("목록을 못 받으면 안내하고, 다시 시도하면 지도가 나온다", async ({ page }) => {
  await page.route("**/camps.json", (route) => route.fulfill({ status: 500 }), { times: 1 });
  await page.goto("/");
  await expect(page.getByText("캠핑장 목록을 불러오지 못했어요")).toBeVisible();
  await page.getByRole("button", { name: "다시 시도" }).click();
  await expect.poll(() => pinPixels(page)).toBeGreaterThan(100);
  await expect(page.getByRole("alert").filter({ hasText: "캠핑장" })).toHaveCount(0);
});
