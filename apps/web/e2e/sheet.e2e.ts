import sample from "../data/camps.sample.json" with { type: "json" };
import { clickTopPin, expect, test } from "./fixtures.ts";

const [first, second] = sample.camps;

test("핀을 누르면 요약과 상세 링크가 나오고 닫을 수 있다", async ({ page }) => {
  await page.route("**/camps.json", (route) =>
    route.fulfill({ json: [{ ...first, suspended: true }] }),
  );
  await page.goto("/");
  await clickTopPin(page);

  const sheet = page.getByRole("complementary", { name: "선택한 캠핑장" });
  await expect(sheet.getByRole("heading", { name: first?.name })).toBeVisible();
  await expect(sheet).toContainText("휴장");
  await expect(sheet).toContainText("캠핑장 확인 필요");
  await expect(sheet.getByRole("link", { name: "자세히 보기" })).toHaveAttribute(
    "href",
    `/camp/${first?.id}/`,
  );
  await sheet.getByRole("button", { name: "닫기" }).click();
  await expect(sheet).toBeHidden();
});

test("같은 자리에 겹친 캠핑장은 목록에서 고른다", async ({ page }) => {
  await page.route("**/camps.json", (route) =>
    route.fulfill({ json: [first, { ...second, lat: first?.lat, lng: first?.lng }] }),
  );
  await page.goto("/");
  await clickTopPin(page);
  await expect(page.getByRole("heading", { name: "이 자리에 캠핑장이 2곳 있어요" })).toBeVisible();
  await page.getByRole("button", { name: second?.name }).click();
  await expect(page.getByRole("heading", { name: second?.name })).toBeVisible();
});
