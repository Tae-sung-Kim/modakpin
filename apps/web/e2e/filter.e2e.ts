import { expect, test } from "./fixtures.ts";

test("조건을 누르면 주소와 개수가 바뀌고, 그 주소로 다시 열면 같다", async ({ page }) => {
  await page.goto("/");
  const count = page.getByRole("status");
  await expect(count).toHaveText("캠핑장 5곳");

  await page.getByRole("button", { name: "겨울 운영" }).click();
  await expect(page).toHaveURL(/\?winter=1$/);
  await expect(count).toHaveText("캠핑장 2곳");

  await page.getByRole("button", { name: "자동차야영장" }).click();
  await expect(count).toHaveText("조건에 맞는 캠핑장이 없어요");

  await page.reload();
  await expect(count).toHaveText("조건에 맞는 캠핑장이 없어요");
  await expect(page.getByRole("button", { name: "겨울 운영" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "자동차야영장" }).click();
  await page.getByRole("button", { name: "겨울 운영" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(count).toHaveText("캠핑장 5곳");
});
