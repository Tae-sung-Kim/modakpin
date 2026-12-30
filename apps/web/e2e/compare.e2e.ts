import type { Page } from "@playwright/test";
import sample from "../data/camps.sample.json" with { type: "json" };
import { clickTopPin, expect, pinPixels, test } from "./fixtures.ts";

const [a, b, c, d] = sample.camps.map((camp) => camp.name);

async function addToCompare(page: Page, name = "") {
  await page.getByRole("searchbox").fill(name);
  const results = page.getByRole("list", { name: "검색 결과" });
  await results
    .getByRole("button")
    .filter({ has: page.getByText(name, { exact: true }) })
    .click();
  await page.getByRole("button", { name: `${name} 비교에 담기` }).click();
}

test("캠핑장을 담아 한 표에서 비교하고, 상세에 갔다 와도 남아 있다", async ({ page }) => {
  await page.goto("/");
  await addToCompare(page, a);
  await expect(page.getByRole("button", { name: "한 곳 더 담아 보세요" })).toBeDisabled();
  await addToCompare(page, b);
  await page.getByRole("button", { name: "전기", exact: true }).click();
  await page.getByRole("button", { name: "2곳 비교하기" }).click();

  const dialog = page.getByRole("dialog", { name: "캠핑장 비교" });
  await expect(dialog.getByRole("columnheader")).toHaveText([a ?? "", b ?? ""]);
  await expect(dialog.getByRole("row", { name: /^반려견/ })).toContainText("동반 불가");
  await expect(dialog.getByRole("row", { name: /^온수/ })).toContainText("있음");

  await dialog.getByRole("link", { name: b }).click();
  await expect(page).toHaveURL(/\/camp\//);
  await page.goBack();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "비교 닫기" }).click();
  await expect(page).not.toHaveURL(/#compare/);
  await expect(page.getByRole("button", { name: "2곳 비교하기" })).toBeVisible();
});

test("지도에서 핀을 차례로 누르면 담지 않아도 그 자리에서 비교한다", async ({ page }) => {
  await page.route("**/camps.json", (route) =>
    route.fulfill({ json: [sample.camps[0], sample.camps[1]] }),
  );
  await page.goto("/");
  await clickTopPin(page);
  const sheet = page.getByRole("complementary", { name: "선택한 캠핑장" });
  await expect(sheet.getByRole("heading", { name: b })).toBeVisible();
  const clickBottomPin = async () => {
    const pin = (await pinPixels(page)).at(-1);
    if (pin) await page.mouse.click(pin.x, pin.y - 5);
  };
  await clickBottomPin();
  // 고른 순서대로 나온다. 창이 뜨지 않고, 담은 목록도 그대로 비어 있다
  await expect(sheet.getByRole("columnheader")).toHaveCount(2);
  await expect(sheet.getByRole("columnheader").first()).toContainText(b ?? "");
  await expect(sheet.getByRole("row", { name: /^반려견/ })).toContainText("소형견만 가능");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("region", { name: "비교에 담은 캠핑장" })).toBeHidden();

  // 하나만 담으면 담은 목록에는 그것만 들어간다
  await sheet.getByRole("button", { name: `${a} 비교에 담기` }).click();
  await expect(
    page.getByRole("region", { name: "비교에 담은 캠핑장" }).getByRole("listitem"),
  ).toHaveCount(1);

  // 상세에 갔다 와도 그대로고, 고른 핀을 다시 누르면 빠진다
  await sheet.getByRole("link", { name: b }).click();
  await expect(page).toHaveURL(/\/camp\//);
  await page.goBack();
  await expect(sheet.getByRole("columnheader")).toHaveCount(2);
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
  await clickBottomPin();
  await expect(sheet.getByRole("heading", { name: b })).toBeVisible();
  await expect(sheet.getByRole("table")).toBeHidden();
});

test("같은 항목을 숨기고, 메모를 남기고, 링크를 복사한다", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  // 받은 링크를 열면 비교표가 바로 나온다
  await page.goto("/?compare=444&compare=7125#compare");
  const dialog = page.getByRole("dialog");
  const sameRow = dialog.getByRole("row", { name: /^유형/ });
  await expect(sameRow).toBeVisible();
  await dialog.getByRole("button", { name: "똑같은 항목 숨기기" }).click();
  await expect(sameRow).toBeHidden();
  await expect(dialog.getByRole("row", { name: /^반려견/ })).toContainText("소형견만 가능");

  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await dialog.getByRole("button", { name: "링크 공유" }).click();
  await expect(dialog.getByRole("status")).toHaveText("비교 링크를 복사했어요");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());

  await dialog.getByRole("textbox", { name: `${a} 메모` }).fill("1박 5만원");
  await page.reload();
  await expect(dialog.getByRole("textbox", { name: `${a} 메모` })).toHaveValue("1박 5만원");
});

test.describe("도로 거리", () => {
  const ROADS: Record<string, object> = {
    "41610": { "444": [150, 120], "7125": [80, 70] },
    "30170": { "444": [90, 80], "7125": null },
  };
  const serveRoads = (page: Page) =>
    page.route("**/road/*.json", (route) =>
      route.fulfill({
        json:
          ROADS[
            route
              .request()
              .url()
              .match(/(\d+)\.json/)?.[1] ?? ""
          ] ?? {},
      }),
    );
  const FROM = "from=41610~민수네&from=30170";

  test("받은 링크로 캠핑장, 출발지, 거리가 그대로 보이고 메모는 링크에 없다", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await serveRoads(page);
    // 없는 캠핑장과 출발지가 섞여도 열린다
    await page.goto(`/?compare=444&compare=없음&compare=7125&from=99999&${FROM}#compare`);
    const dialog = page.getByRole("dialog", { name: "캠핑장 비교" });
    await expect(dialog.getByRole("columnheader")).toHaveCount(2);
    const row = (name: RegExp) => dialog.getByRole("row", { name });
    await expect(row(/^민수네/)).toContainText("150km · 2시간");
    await expect(row(/^민수네/)).toContainText("80km · 1시간 10분");
    await expect(row(/^출발지 2/)).toContainText(/도로 거리를 알 수 없음 \(직선 \d+km\)/);
    await expect(row(/^제일 오래 걸리는 사람/)).toContainText("알 수 없음");
    await expect(dialog.getByText("민수네: 경기도 광주시")).toBeVisible();
    await expect(dialog.getByRole("link", { name: /OpenStreetMap/ })).toBeVisible();

    await dialog.getByRole("textbox", { name: `${a} 메모` }).fill("비밀 메모");
    await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined }));
    await dialog.getByRole("button", { name: "링크 공유" }).click();
    await expect(dialog.getByRole("status")).toHaveText("비교 링크를 복사했어요");
    const link = decodeURIComponent(await page.evaluate(() => navigator.clipboard.readText()));
    expect(link).toContain("41610~민수네");
    expect(link).not.toContain("비밀");
  });

  test("비교 창에서 출발지를 넣으면 비교 창으로 돌아와 거리를 본다", async ({ page }) => {
    await serveRoads(page);
    await page.goto("/?compare=444&compare=7125#compare");
    const dialog = page.getByRole("dialog", { name: "캠핑장 비교" });
    await dialog.getByRole("button", { name: "출발지 넣고 거리 보기" }).click();
    const origin = page.getByRole("dialog", { name: "어디서 출발해요?" });
    await origin.getByRole("searchbox").fill("광주시");
    await origin.getByRole("button", { name: "경기도 광주시", exact: true }).click();
    await origin.getByRole("button", { name: "다 골랐어요" }).click();
    await expect(origin).toBeHidden();
    // 이 주소를 공유하면 받은 사람에게도 비교 창이 열린다
    await expect(page).toHaveURL(/from=41610#compare$/);
    await expect(dialog.getByRole("row", { name: /^출발지 1/ })).toContainText("80km");
    await expect(dialog.getByRole("row", { name: /^제일 오래/ })).toBeHidden();
    await dialog.getByRole("button", { name: "비교 닫기" }).click();
    await expect(page.getByRole("complementary", { name: "가까운 순 목록" })).toBeHidden();
  });

  for (const file of ["origins.json", "road/30170.json"]) {
    test(`${file}을 못 받으면 지도 위 비교에서 다시 시도할 수 있다`, async ({ page }) => {
      await serveRoads(page);
      await page.route(`**/${file}`, (route) => route.abort(), { times: 1 });
      await page.goto(`/?pick=444&pick=7125&${FROM}`);
      const sheet = page.getByRole("complementary", { name: "선택한 캠핑장" });
      await expect(sheet.getByText("거리 정보를 불러오지 못했어요")).toBeVisible();
      await expect(sheet.getByRole("row", { name: /^반려견/ })).toBeVisible();
      await sheet.getByRole("button", { name: "다시 시도" }).click();
      await expect(sheet.getByRole("row", { name: /^민수네/ })).toContainText("150km");
    });
  }
});

test.describe("휴대폰", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test("세 곳 비교표가 가로로 넘치지 않는다", async ({ page }) => {
    const query = sample.camps.slice(0, 3).map((camp) => `compare=${camp.id}`);
    query.push("from=41610~WWWWWWWWWW", "from=30170~가나다라마바사아자차");
    await page.goto(`/?${query.join("&")}`);
    await page.getByRole("button", { name: "3곳 비교하기" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("columnheader")).toHaveCount(3);
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.getByRole("button", { name: "비교 닫기" }).click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });

  test("지도에서 네 곳을 고르면 최근 세 곳을 비교한다", async ({ page }) => {
    const query = sample.camps.slice(0, 3).map((camp) => `pick=${camp.id}`);
    await page.goto(`/?${query.join("&")}`);
    const sheet = page.getByRole("complementary", { name: "선택한 캠핑장" });
    await expect(sheet.getByRole("columnheader")).toHaveCount(3);
    expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole("searchbox").fill(d ?? "");
    await page.getByRole("list", { name: "검색 결과" }).getByRole("button").click();
    await expect(sheet.getByRole("columnheader").last()).toContainText(d ?? "");
    await expect(sheet.getByRole("columnheader")).toHaveCount(3);
    await expect(sheet).not.toContainText(a ?? "");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  });

  test("비교표를 접으면 한 줄만 남고, 접은 채로 더 고를 수 있다", async ({ page }) => {
    await page.goto("/?pick=444&pick=7125");
    const sheet = page.getByRole("complementary", { name: "선택한 캠핑장" });
    // 다른 점부터 보여 준다
    await expect(sheet.getByRole("row", { name: /^반려견/ })).toBeVisible();
    await expect(sheet.getByRole("row", { name: /^유형/ })).toBeHidden();
    await sheet.getByRole("button", { name: "다른 점만" }).click();
    await expect(sheet.getByRole("row", { name: /^유형/ })).toBeVisible();

    await sheet.getByRole("button", { name: "접기" }).click();
    await expect(sheet.getByRole("table")).toBeHidden();
    expect((await sheet.boundingBox())?.height).toBeLessThan(80);
    await page.getByRole("searchbox").fill(d ?? "");
    await page.getByRole("list", { name: "검색 결과" }).getByRole("button").click();
    await expect(sheet.getByRole("paragraph").filter({ hasText: "고른 3곳 비교" })).toBeVisible();
    await expect(sheet.getByRole("table")).toBeHidden();
    await sheet.getByRole("button", { name: "펼치기" }).click();
    await expect(sheet.getByRole("columnheader")).toHaveCount(3);
  });

  test("세 곳까지 담고, 빼면 다시 담을 수 있다", async ({ page }) => {
    await page.goto("/");
    for (const name of [a, b, c]) await addToCompare(page, name);
    await page.getByRole("searchbox").fill(d ?? "");
    await page.getByRole("list", { name: "검색 결과" }).getByRole("button").click();
    await expect(page.getByRole("button", { name: `${d} 비교는 3곳까지` })).toBeDisabled();
    await page.getByRole("button", { name: `${a} 비교에서 빼기` }).click();
    await expect(page.getByRole("button", { name: `${d} 비교에 담기` })).toBeEnabled();
  });
});
