import sample from "../data/camps.sample.json" with { type: "json" };
import { expect, pinPixels, test } from "./fixtures.ts";

const [first, second] = sample.camps;

test("이름 일부로 찾아 고르면 지도가 그 위치로 움직인다", async ({ page }) => {
  await page.goto("/");
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
  const box = page.getByRole("searchbox");
  await box.fill("판앤팜");
  await page.getByRole("list", { name: "검색 결과" }).getByRole("button").click();

  await expect(page.getByRole("heading", { name: first?.name })).toBeVisible();
  await expect(box).toHaveValue("");
  // 확대되면 고른 핀 하나만 지도 가운데에 남는다
  const map = await page.getByRole("region", { name: "캠핑장 지도" }).boundingBox();
  if (!map) throw new Error("지도가 없습니다.");
  await expect
    .poll(async () => {
      const pins = await pinPixels(page);
      return pins.length > 0 && pins.every(({ x }) => Math.abs(x - (map.x + map.width / 2)) < 15);
    })
    .toBe(true);
});

test("지역으로도 찾고, 없으면 안내한다", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("searchbox");
  await box.fill("충남 부여");
  await expect(page.getByRole("list", { name: "검색 결과" })).toContainText(first?.name ?? "");
  await box.fill("없는캠핑장");
  await expect(page.getByText("찾는 캠핑장이 없어요")).toBeVisible();
});

test("좌표가 없는 캠핑장은 상세 페이지로 보낸다", async ({ page }) => {
  await page.route("**/camps.json", (route) =>
    route.fulfill({ json: [{ ...second, lat: null, lng: null }] }),
  );
  await page.goto("/");
  await page.getByRole("searchbox").fill(second?.name ?? "");
  await expect(page.getByRole("list", { name: "검색 결과" }).getByRole("link")).toHaveAttribute(
    "href",
    `/camp/${second?.id}/`,
  );
});

test("결과가 많으면 50곳만 보여 주고 더 적어 달라고 한다", async ({ page }) => {
  const camps = Array.from({ length: 60 }, (_, i) => ({ ...sample.camps[0], id: `${i}` }));
  await page.route("**/camps.json", (route) => route.fulfill({ json: camps }));
  await page.goto("/");
  await page.getByRole("searchbox").fill("판앤팜");
  await expect(page.getByRole("list", { name: "검색 결과" }).getByRole("listitem")).toHaveCount(50);
  await expect(page.getByText("60곳 중 50곳만 보여요")).toBeVisible();
});
