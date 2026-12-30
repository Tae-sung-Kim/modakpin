import { expect, test } from "vitest";
import { parseUrl, toQuery } from "../lib/filter.ts";

const read = (query: string) => parseUrl(new URLSearchParams(query));

test("화면 상태를 주소로 바꿨다가 다시 읽으면 같다", () => {
  const state = {
    filter: { power: true, winter: true, types: ["글램핑", "카라반"] },
    compareIds: ["1"],
    pickIds: ["3", "2"],
    from: [
      { code: "41610", name: "민 & <b>~+%" },
      { code: "30170", name: "" },
    ],
  };
  expect(read(toQuery(state))).toEqual(state);
});

test("아무것도 없으면 빈 문자열이다", () => {
  expect(toQuery({ filter: { power: false, types: [] } })).toBe("");
});

test("모르는 값은 무시한다", () => {
  expect(read("power=yes&type=호텔&x=1&from=서울&from=123&from=")).toEqual({
    filter: {},
    compareIds: [],
    pickIds: [],
    from: [],
  });
});

test("캠핑장과 출발지는 겹치지 않게 4곳까지만 읽는다", () => {
  expect(read(toQuery({ compareIds: ["1", "1", "2", "3", "4", "5"] })).compareIds).toEqual([
    "1",
    "2",
    "3",
    "4",
  ]);
  const codes = ["11110", "11110", "11140", "11170", "11200", "11215"];
  const from = codes.map((code) => ({ code, name: "" }));
  expect(read(toQuery({ from })).from.map(({ code }) => code)).toEqual([
    "11110",
    "11140",
    "11170",
    "11200",
  ]);
});

test("링크의 긴 출발지 이름은 10자로 자른다", () => {
  expect(read(`from=41610~${"가".repeat(500)}`).from[0]?.name).toBe("가".repeat(10));
});
