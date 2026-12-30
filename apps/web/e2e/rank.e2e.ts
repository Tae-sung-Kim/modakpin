import type { Page } from "@playwright/test";
import sample from "../data/camps.sample.json" with { type: "json" };
import { expect, test } from "./fixtures.ts";

// 샘플 캠핑장: 444 판앤팜, 7125 네스트, 100236 양평네스트, 102073 코브 노마드(전기 정보 없음), 102169 타임투스테이
const ROADS: Record<string, object> = {
  "41610": {
    "444": [150, 120],
    "7125": [80, 70],
    "100236": [50, 45],
    "102073": [60, 65],
    "102169": null,
  },
  "30170": {
    "444": [90, 80],
    "7125": [210, 170],
    "100236": [180, 140],
    "102073": [160, 110],
    "102169": [100, 75],
  },
};
const FROM = "/?from=41610~민수네&from=30170";

async function serveRoads(page: Page) {
  const requested: string[] = [];
  await page.route("**/road/*.json", (route) => {
    const code =
      route
        .request()
        .url()
        .match(/(\d+)\.json/)?.[1] ?? "";
    requested.push(code);
    return route.fulfill({ json: ROADS[code] ?? {} });
  });
  return requested;
}

const listOf = (page: Page) => page.getByRole("complementary", { name: "가까운 순 목록" });
const names = (page: Page) =>
  listOf(page)
    .getByRole("list", { name: "추천 순서" })
    .locator("> li")
    .evaluateAll((rows) => rows.map((row) => row.querySelector("button")?.textContent));

test("모두에게 덜 먼 순으로 보여 주고, 필터를 바꾸면 목록도 바뀐다", async ({ page }) => {
  const requested = await serveRoads(page);
  await page.goto(FROM);
  await page.getByRole("button", { name: "덜 먼 순" }).click();

  await expect(listOf(page).getByRole("heading")).toHaveText("모두에게 덜 먼 순");
  // 제일 오래 걸리는 시간: 코브 110, 판앤팜 120, 양평 140, 네스트 170, 값이 없는 곳은 맨 뒤
  const order = [
    "코브 노마드",
    "판앤팜 치유정원",
    "양평네스트캠핑장",
    "네스트캠핑장",
    "타임투스테이",
  ];
  await expect.poll(() => names(page)).toEqual(order);
  const rows = listOf(page).getByRole("list", { name: "추천 순서" }).locator("> li");
  await expect(rows.first()).toContainText("민수네60km · 1시간 5분");
  await expect(rows.last()).toContainText(/도로 거리를 알 수 없음 \(직선 \d+km\)/);
  expect(requested.sort()).toEqual(["30170", "41610"]);

  await page.getByRole("button", { name: "전기", exact: true }).click();
  await expect.poll(() => names(page)).toEqual(order.slice(1));
  expect(requested).toHaveLength(2);
});

test("목록에서 비교에 담고, 캠핑장을 보고 닫으면 목록으로 돌아온다", async ({ page }) => {
  await serveRoads(page);
  await page.goto(FROM);
  await page.getByRole("button", { name: "덜 먼 순" }).click();
  await listOf(page).getByRole("button", { name: "코브 노마드 비교에 담기" }).click();
  await expect(page).toHaveURL(/compare=102073/);
  await listOf(page).getByRole("button", { name: "판앤팜 치유정원", exact: true }).click();
  const summary = page.getByRole("complementary", { name: "선택한 캠핑장" });
  await summary.getByRole("button", { name: "닫기" }).click();
  await expect(listOf(page)).toBeVisible();
  await listOf(page).getByRole("button", { name: "닫기" }).click();
  await expect(listOf(page)).toBeHidden();
});

test("출발지를 고르고 창을 닫으면 가까운 순 목록이 열린다", async ({ page }) => {
  await serveRoads(page);
  await page.goto("/");
  await page.getByRole("button", { name: "출발지" }).click();
  const dialog = page.getByRole("dialog", { name: "어디서 출발해요?" });
  await dialog.getByRole("searchbox").fill("광주시");
  await dialog.getByRole("button", { name: "경기도 광주시", exact: true }).click();
  await dialog.getByRole("button", { name: "다 골랐어요" }).click();
  await expect(listOf(page).getByRole("heading")).toHaveText("출발지 1에서 가까운 순");
  await expect.poll(async () => (await names(page))[0]).toBe("양평네스트캠핑장");
});

test("거리 파일을 못 받으면 다시 시도할 수 있다", async ({ page }) => {
  await serveRoads(page);
  await page.route("**/road/30170.json", (route) => route.abort(), { times: 1 });
  await page.goto(FROM);
  await page.getByRole("button", { name: "덜 먼 순" }).click();
  await listOf(page).getByRole("button", { name: "다시 시도" }).click();
  await expect.poll(async () => (await names(page)).length).toBe(5);
});

test.describe("휴대폰", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test("이름이 길어도 가로로 넘치지 않는다", async ({ page }) => {
    await serveRoads(page);
    await page.goto("/?from=41610~WWWWWWWWWW&from=30170~가나다라마바사아자차");
    await page.getByRole("button", { name: "덜 먼 순" }).click();
    await expect.poll(async () => (await names(page)).length).toBe(5);
    expect(await listOf(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });
});

test("더 펼친 목록에서 캠핑장을 보고 닫으면 보던 자리로 돌아온다", async ({ page }) => {
  const camps = Array.from({ length: 60 }, (_, i) => ({
    ...sample.camps[0],
    id: `${i}`,
    name: `캠핑장 ${i}`,
  }));
  await page.route("**/camps.json", (route) => route.fulfill({ json: camps }));
  await page.goto("/?from=41610");
  await page.getByRole("button", { name: "가까운 순" }).click();
  await listOf(page).getByRole("button", { name: "더 보기" }).click();
  await listOf(page).getByRole("button", { name: "캠핑장 35", exact: true }).click();
  await expect(listOf(page)).toBeHidden();
  await page
    .getByRole("complementary", { name: "선택한 캠핑장" })
    .getByRole("button", { name: "닫기" })
    .click();
  await expect(listOf(page)).toBeFocused();
  await expect(
    listOf(page).getByRole("button", { name: "캠핑장 35", exact: true }),
  ).toBeInViewport();
});
