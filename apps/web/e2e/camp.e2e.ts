import sample from "../data/camps.sample.json" with { type: "json" };
import { clickTopPin, expect, test } from "./fixtures.ts";

const [camp] = sample.camps;

test("지도에서 상세 페이지로 가면 정보와 위치 지도가 나온다", async ({ page }) => {
  await page.route("**/camps.json", (route) => route.fulfill({ json: [camp] }));
  await page.goto("/");
  await clickTopPin(page);
  await page.getByRole("link", { name: "자세히 보기" }).click();

  await expect(page).toHaveURL(`/camp/${camp?.id}/`);
  await expect(page).toHaveTitle(`${camp?.name} | 모닥핀`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(camp?.name ?? "");
  await expect(page.getByRole("link", { name: "네이버에서 예약 찾기" })).toHaveAttribute(
    "href",
    `https://search.naver.com/search.naver?query=${encodeURIComponent(`${camp?.sigungu} ${camp?.name} 예약`)}`,
  );
  const miniMap = page.getByRole("img", { name: "위치 지도" });
  await miniMap.scrollIntoViewIfNeeded();
  await expect(miniMap.locator("canvas")).toBeAttached();
});
