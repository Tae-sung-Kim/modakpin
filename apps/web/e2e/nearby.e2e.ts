import { expect, pinPixels, test } from "./fixtures.ts";

// 샘플의 양평네스트캠핑장 근처
const YANGPYEONG = { latitude: 37.5, longitude: 127.6 };
const list = { name: "가까운 캠핑장" };

test("내 주변 캠핑장을 가까운 순으로 보여 주고, 고르면 요약이 나온다", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(YANGPYEONG);
  await page.goto("/");
  await page.getByRole("button", { name: "내 주변" }).click();

  const sheet = page.getByRole("complementary", list);
  await expect(sheet.getByRole("heading")).toContainText("내 위치에서 30km 안");
  const distances = (await sheet.getByText(/^\d+\.\dkm$/).allTextContents()).map(Number.parseFloat);
  expect(distances.length).toBeGreaterThan(0);
  expect(distances).toEqual([...distances].sort((a, b) => a - b));

  await sheet.getByRole("listitem").first().getByRole("button").click();
  const summary = page.getByRole("complementary", { name: "선택한 캠핑장" });
  await expect(summary).toBeVisible();
  // 요약을 닫으면 목록으로 돌아간다
  await summary.getByRole("button", { name: "닫기" }).click();
  await expect(sheet).toBeVisible();
});

test("위치 권한이 없으면 다른 방법을 안내한다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "내 주변" }).click();
  await expect(page.getByText("반경을 직접 그려 보세요")).toBeVisible();
});

test("지도에 원을 그리면 그 안의 캠핑장이 나온다", async ({ page }) => {
  await page.goto("/");
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
  const [pin] = await pinPixels(page);
  if (!pin) throw new Error("핀이 없습니다.");
  await page.getByRole("button", { name: "반경 그리기" }).click();
  await expect(page.getByText("가운데를 누른 채 끌어서")).toBeVisible();

  await page.mouse.move(pin.x, pin.y + 5);
  await page.mouse.down();
  await page.mouse.move(pin.x + 40, pin.y + 5, { steps: 5 });
  await page.mouse.up();

  const sheet = page.getByRole("complementary", list);
  await expect(sheet.getByRole("heading")).toContainText(/반경 \d+\.\dkm 안/);
  await expect(sheet.getByRole("listitem")).not.toHaveCount(0);
  await expect(page.getByRole("button", { name: "반경 그리기" })).toBeVisible();
});
