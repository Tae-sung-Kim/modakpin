import { expect, pinPixels, test } from "./fixtures.ts";

test("지도에 캠핑장을 그리고 목록은 한 번만 받는다", async ({ page }) => {
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/camps.json")) requests++;
  });
  await page.goto("/");
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
  await expect(page.getByRole("status")).toHaveText("캠핑장 5곳");
  expect(requests).toBe(1);
});

test("목록을 못 받으면 안내하고, 다시 시도하면 지도가 나온다", async ({ page }) => {
  await page.route("**/camps.json", (route) => route.fulfill({ status: 500 }), { times: 1 });
  await page.goto("/");
  await expect(page.getByText("캠핑장 목록을 불러오지 못했어요")).toBeVisible();
  await page.getByRole("button", { name: "다시 시도" }).click();
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
  await expect(page.getByRole("alert").filter({ hasText: "캠핑장" })).toHaveCount(0);
});
