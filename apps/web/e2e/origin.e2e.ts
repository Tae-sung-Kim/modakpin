import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.ts";

const dialogOf = (page: Page) => page.getByRole("dialog", { name: "어디서 출발해요?" });

async function add(page: Page, text: string, name: string) {
  const dialog = dialogOf(page);
  await dialog.getByRole("searchbox").fill(text);
  await dialog.getByRole("button", { name, exact: true }).click();
}

test("출발지를 고르고 이름을 붙이면 주소에 남고, 다시 열어도 같다", async ({ page }) => {
  const files: string[] = [];
  page.on("request", (request) => files.push(new URL(request.url()).pathname));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "출발지" })).toBeVisible();
  // 고르기 전에는 출발지 자료를 받지 않는다
  expect(files.filter((path) => /origins|road/.test(path))).toEqual([]);

  await page.getByRole("button", { name: "출발지" }).click();
  await add(page, "광주시", "경기도 광주시");
  await add(page, "대전 서구", "대전광역시 서구");
  const name = "민수 & <b>~";
  await dialogOf(page).getByRole("textbox", { name: "경기도 광주시 이름" }).fill(name);
  await page.keyboard.press("Escape");

  const legend = page.getByRole("list", { name: "지도 범례" });
  await expect(legend).toContainText(`${name} (출발지)`);
  await expect(legend).toContainText("출발지 2");
  await page.reload();
  await expect(legend).toContainText(name);

  // 이름을 지우거나 앞의 출발지를 빼면 번호가 다시 붙는다
  await page.getByRole("button", { name: "출발지 2곳" }).click();
  await dialogOf(page).getByRole("button", { name: "경기도 광주시 빼기" }).click();
  await expect(dialogOf(page).getByRole("listitem")).toHaveCount(1);
  await expect(page).not.toHaveURL(/41610/);
  await expect(legend).toContainText("출발지 1");
});

test("출발지는 네 곳까지 고른다", async ({ page }) => {
  await page.goto("/?from=11110&from=11140&from=11170");
  await page.getByRole("button", { name: "출발지 3곳" }).click();
  await add(page, "수원", "경기도 수원시");
  await expect(dialogOf(page).getByText("4곳을 모두 골랐어요")).toBeVisible();
  await expect(dialogOf(page).getByRole("searchbox")).toBeHidden();
});

test("없는 지역 코드가 섞인 링크에서도 네 곳을 채운다", async ({ page }) => {
  await page.goto("/?from=99999&from=11110&from=11140&from=11170");
  await page.getByRole("button", { name: "출발지 3곳" }).click();
  await add(page, "수원", "경기도 수원시");
  await expect(
    dialogOf(page).getByRole("list", { name: "고른 출발지" }).getByRole("listitem"),
  ).toHaveCount(4);
});

test("내 위치는 가장 가까운 시·군·구로 바꿔 넣는다", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 37.5, longitude: 127.49 });
  await page.goto("/");
  await page.getByRole("button", { name: "출발지" }).click();
  await dialogOf(page).getByRole("button", { name: "내 위치" }).click();
  await expect(dialogOf(page).getByRole("list", { name: "고른 출발지" })).toContainText("양평군");
  // 정확한 위치는 주소에 남기지 않는다
  expect(new URL(page.url()).search).toBe("?from=41830");
});

test("목록을 못 받으면 다시 시도할 수 있다", async ({ page }) => {
  await page.route("**/origins.json", (route) => route.abort(), { times: 1 });
  await page.goto("/");
  await page.getByRole("button", { name: "출발지" }).click();
  await dialogOf(page).getByRole("button", { name: "다시 시도" }).click();
  await add(page, "제주시", "제주특별자치도 제주시");
  await expect(dialogOf(page).getByRole("listitem")).toHaveCount(1);
});

test.describe("휴대폰", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });

  test("네 곳을 골라도 가로로 넘치지 않는다", async ({ page }) => {
    await page.goto("/?from=11110~가나다라마바사아자차&from=11140&from=11170&from=36110");
    const width = () => page.evaluate(() => document.documentElement.scrollWidth);
    await expect(page.getByRole("list", { name: "지도 범례" })).toContainText("출발지 4");
    expect(await width()).toBe(360);
    await page.getByRole("button", { name: "출발지 4곳" }).click();
    const dialog = dialogOf(page);
    await expect(dialog.getByRole("listitem")).toHaveCount(4);
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});
