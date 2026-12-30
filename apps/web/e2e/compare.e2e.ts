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

test("같은 항목을 숨기고, 거리를 보고, 메모를 남기고, 링크를 복사한다", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation", "clipboard-read", "clipboard-write"]);
  await context.setGeolocation({ latitude: 37.5, longitude: 127 });
  // 받은 링크를 열면 비교표가 바로 나온다
  await page.goto("/?compare=444&compare=7125#compare");
  const dialog = page.getByRole("dialog");
  const sameRow = dialog.getByRole("row", { name: /^유형/ });
  await expect(sameRow).toBeVisible();
  await dialog.getByRole("button", { name: "똑같은 항목 숨기기" }).click();
  await expect(sameRow).toBeHidden();
  await expect(dialog.getByRole("row", { name: /^반려견/ })).toContainText("소형견만 가능");

  await dialog.getByRole("button", { name: "내 위치에서 거리" }).click();
  await expect(dialog.getByRole("row", { name: /^내 위치에서/ })).toContainText(/\d+km/);

  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await dialog.getByRole("button", { name: "링크 공유" }).click();
  await expect(dialog.getByRole("status")).toHaveText("비교 링크를 복사했어요");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());

  await dialog.getByRole("textbox", { name: `${a} 메모` }).fill("1박 5만원");
  await page.reload();
  await expect(dialog.getByRole("textbox", { name: `${a} 메모` })).toHaveValue("1박 5만원");
});

test.describe("휴대폰", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test("세 곳 비교표가 가로로 넘치지 않는다", async ({ page }) => {
    const query = sample.camps.slice(0, 3).map((camp) => `compare=${camp.id}`);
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
