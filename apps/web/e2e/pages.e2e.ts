import { expect, test } from "./fixtures.ts";

for (const path of ["/", "/camp/444/", "/region/", "/region/충청남도/", "/privacy/"]) {
  test(`${path} 푸터에 출처와 개인정보처리방침 링크가 있다`, async ({ page }) => {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("한국관광공사 고캠핑");
    await expect(footer.getByRole("link", { name: "개인정보처리방침" })).toHaveAttribute(
      "href",
      "/privacy/",
    );
  });
}

test("없는 주소는 한국어로 안내한다", async ({ page }) => {
  await page.goto("/camp/없는곳/");
  await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없어요" })).toBeVisible();
});
