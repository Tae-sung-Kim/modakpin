import { test as base, expect } from "@playwright/test";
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
    await use(page);
  },
});
