import sample from "../data/camps.sample.json" with { type: "json" };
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

test("확대하면 캠핑장 이름이 나오고, 이름을 눌러도 선택된다", async ({ page }) => {
  // 이름 글자색의 화면 좌표
  const nameAt = () =>
    page.locator("canvas").evaluateAll((canvases) => {
      const points: { x: number; y: number }[] = [];
      for (const canvas of canvases as HTMLCanvasElement[]) {
        const { width, height } = canvas;
        const { left, top } = canvas.getBoundingClientRect();
        const data = canvas.getContext("2d")?.getImageData(0, 0, width, height).data ?? [];
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] === 17 && data[i + 1] === 26 && data[i + 2] === 51) {
            points.push({ x: left + ((i / 4) % width), y: top + Math.floor(i / 4 / width) });
          }
        }
      }
      // 핀에서 가장 먼 글자
      return points.sort((a, b) => a.x - b.x)[0];
    });
  await page.route("**/camps.json", (route) => route.fulfill({ json: [sample.camps[0]] }));
  await page.goto("/");
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
  expect(await nameAt()).toBeUndefined();

  // 검색으로 가까이 간 뒤 선택을 풀고 이름을 누른다
  const name = sample.camps[0]?.name ?? "";
  await page.getByRole("searchbox").fill(name);
  await page.getByRole("list", { name: "검색 결과" }).getByRole("button").click();
  const sheet = page.getByRole("complementary", { name: "선택한 캠핑장" });
  await sheet.getByRole("button", { name: "닫기" }).click();
  await page.waitForTimeout(600); // 지도가 움직이는 시간(400ms)
  await expect.poll(nameAt).toBeDefined();
  const at = await nameAt();
  if (at) await page.mouse.click(at.x, at.y);
  await expect(sheet.getByRole("heading", { name })).toBeVisible();
});

test("조건에 맞지 않는 캠핑장도 검색해서 고르면 핀이 보인다", async ({ page }) => {
  // 코브 노마드는 전기 정보가 없다
  const camp = sample.camps.find(({ id }) => id === "102073");
  await page.route("**/camps.json", (route) => route.fulfill({ json: [camp] }));
  await page.goto("/?power=1");
  await expect(page.getByRole("status")).toHaveText("조건에 맞는 캠핑장이 없어요");
  expect(await pinPixels(page)).toHaveLength(0);
  await page.getByRole("searchbox").fill("코브");
  await page.getByRole("list", { name: "검색 결과" }).getByRole("button").click();
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
});
