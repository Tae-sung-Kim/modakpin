import type { CampDetail } from "@modakpin/types";
import { expect, test } from "vitest";
import { groupBySido, groupBySigungu } from "../lib/regions.ts";

const camp = (name: string, sido: string | null, sigungu: string | null) =>
  ({ name, sido, sigungu }) as CampDetail;

test("시도별로 묶고 시도를 모르면 뺀다", () => {
  const groups = groupBySido([
    camp("a", "충청남도", null),
    camp("b", "경기도", null),
    camp("c", null, null),
  ]);
  expect(groups.map(([sido, camps]) => [sido, camps.length])).toEqual([
    ["경기도", 1],
    ["충청남도", 1],
  ]);
});

test("시군구별 이름순이고, 시군구를 몰라도 빠지지 않는다", () => {
  const groups = groupBySigungu([
    camp("나", "경기도", "양평군"),
    camp("가", "경기도", "양평군"),
    camp("다", "경기도", null),
  ]);
  expect(groups.map(([name, camps]) => [name, camps.map((c) => c.name)])).toEqual([
    ["시군구 정보 없음", ["다"]],
    ["양평군", ["가", "나"]],
  ]);
});
