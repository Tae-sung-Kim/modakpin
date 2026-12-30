import { expect, test } from "vitest";
import sample from "../data/camps.sample.json";
import { campFacts } from "../lib/campText.ts";

const values = (patch: object) =>
  campFacts({ ...sample.camps[0], ...patch } as never).map((fact) => fact.value);

test("정보가 없으면 캠핑장 확인 필요로 보여 준다", () => {
  expect(values({ hasPower: null, petAllowed: null, winterOpen: null })).toEqual(
    Array(3).fill("캠핑장 확인 필요"),
  );
});

test("전기 false는 안 된다고 단정하지 않는다", () => {
  expect(values({ hasPower: false, petAllowed: false, winterOpen: false })).toEqual([
    "캠핑장 확인 필요",
    "동반 불가",
    "운영 안 함",
  ]);
});

test("소형견만 되는 곳은 따로 알린다", () => {
  expect(values({ petAllowed: true, petSmallOnly: true })[1]).toBe("소형견만 가능");
});
