import { test as base, expect, type Page } from "@playwright/test";
import sample from "../data/camps.sample.json" with { type: "json" };

export { expect };

/** 로컬에 실제 데이터가 있어도 결과가 같도록 샘플 목록을 준다. 외부 서버(지도 타일)는 막는다. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(
      (url) => url.hostname !== "localhost",
      (route) => route.abort(),
    );
    await page.route("**/camps.json", (route) => route.fulfill({ json: sample.camps }));
    await page.route("**/road/*.json", (route) => route.fulfill({ json: {} }));
    await use(page);
  },
});

/** 지도에 핀 색(전기 주황, 나머지와 묶음은 남색)이 칠해진 화면 좌표. 위에서 아래 순서다. */
export const pinPixels = (page: Page) =>
  page.locator("canvas").evaluateAll((canvases) => {
    const found: { x: number; y: number }[] = [];
    for (const canvas of canvases as HTMLCanvasElement[]) {
      const { width, height } = canvas;
      const { left, top } = canvas.getBoundingClientRect();
      const data = canvas.getContext("2d")?.getImageData(0, 0, width, height).data ?? [];
      for (let i = 0; i < data.length; i += 4) {
        const color = `${data[i]},${data[i + 1]},${data[i + 2]}`;
        if (color === "30,42,74" || color === "201,64,12") {
          found.push({ x: left + ((i / 4) % width), y: top + Math.floor(i / 4 / width) });
        }
      }
    }
    return found;
  });

/** 지도에서 가장 위에 있는 핀을 누른다. */
export async function clickTopPin(page: Page) {
  await expect.poll(async () => (await pinPixels(page)).length).toBeGreaterThan(100);
  const [pin] = await pinPixels(page);
  if (pin) await page.mouse.click(pin.x, pin.y + 5);
}
