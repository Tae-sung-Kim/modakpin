import { expect, test } from "vitest";
import { filterToQuery, parseFilter } from "../lib/filter.ts";

test("조건을 주소로 바꿨다가 다시 읽으면 같다", () => {
  const filter = { power: true, winter: true, types: ["글램핑", "카라반"] };
  expect(parseFilter(new URLSearchParams(filterToQuery(filter)))).toEqual(filter);
});

test("조건이 없으면 빈 문자열이다", () => {
  expect(filterToQuery({ power: false, types: [] })).toBe("");
});

test("모르는 값은 무시한다", () => {
  expect(parseFilter(new URLSearchParams("power=yes&type=호텔&x=1"))).toEqual({});
});
