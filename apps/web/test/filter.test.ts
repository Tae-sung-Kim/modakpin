import { expect, test } from "vitest";
import { parseCompare, parseFilter, parsePicks, toQuery } from "../lib/filter.ts";

test("조건을 주소로 바꿨다가 다시 읽으면 같다", () => {
  const filter = { power: true, winter: true, types: ["글램핑", "카라반"] };
  expect(parseFilter(new URLSearchParams(toQuery(filter)))).toEqual(filter);
});

test("조건이 없으면 빈 문자열이다", () => {
  expect(toQuery({ power: false, types: [] })).toBe("");
});

test("모르는 값은 무시한다", () => {
  expect(parseFilter(new URLSearchParams("power=yes&type=호텔&x=1"))).toEqual({});
});

test("비교에 담은 캠핑장은 조건과 함께 주소에 남고, 4곳까지만 읽는다", () => {
  const params = new URLSearchParams(toQuery({ power: true }, ["1", "2"]));
  expect(parseFilter(params)).toEqual({ power: true });
  expect(parseCompare(params)).toEqual(["1", "2"]);
  expect(parseCompare(new URLSearchParams(toQuery({}, ["1", "1", "2", "3", "4", "5"])))).toEqual([
    "1",
    "2",
    "3",
    "4",
  ]);
});

test("지도에서 고른 캠핑장은 담은 캠핑장과 섞이지 않는다", () => {
  const params = new URLSearchParams(toQuery({}, ["1"], ["3", "2"]));
  expect(parseCompare(params)).toEqual(["1"]);
  expect(parsePicks(params)).toEqual(["3", "2"]);
});
