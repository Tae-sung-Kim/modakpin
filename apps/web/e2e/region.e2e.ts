import { expect, test } from "./fixtures.ts";

test("지역 목록에서 상세 페이지까지 갈 수 있다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "지역별 캠핑장" }).click();
  await page.getByRole("link", { name: "충청남도" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("충청남도 캠핑장");
  await page.getByRole("link", { name: "판앤팜 치유정원" }).click();
  await expect(page).toHaveURL("/camp/444/");

  // 주소를 직접 열어도 나온다
  await page.goto("/region/충청남도/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("충청남도 캠핑장");
});
