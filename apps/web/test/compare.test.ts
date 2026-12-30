import type { CampSummary } from "@modakpin/types";
import { expect, test } from "vitest";
import sample from "../data/camps.sample.json";
import { addPick, compareRows } from "../lib/compare.ts";

const base = sample.camps[0] as CampSummary;

test("이용 조건과 시설을 캠핑장 순서대로 나란히 놓는다", () => {
  const rows = compareRows([
    { ...base, hasPower: true, facilities: ["전기", "온수"] },
    { ...base, hasPower: null, suspended: true, facilities: ["마트.편의점"] },
  ]);
  const row = (label: string) => rows.find((r) => r.label === label)?.values;
  expect(row("운영")).toEqual(["운영 중", "휴장"]);
  expect(row("전기")).toEqual(["사용 가능", "캠핑장 확인 필요"]);
  expect(row("온수")).toEqual(["있음", "-"]);
  expect(row("마트·편의점")).toEqual(["-", "있음"]);
  expect(rows.filter((r) => r.label === "전기")).toHaveLength(1);
});

test("모두 같은 줄을 알려 주고, 위치를 알면 거리를 넣는다", () => {
  const camps = [base, { ...base, petAllowed: true, lat: null, lng: null }];
  const rows = compareRows(camps, { lat: base.lat ?? 0, lng: base.lng ?? 0 });
  const row = (label: string) => rows.find((r) => r.label === label);
  expect(row("전기")?.same).toBe(true);
  expect(row("반려견")?.same).toBe(false);
  expect(row("내 위치에서")?.values).toEqual(["0km", "-"]);
});

test("고른 목록이 넘치면 먼저 고른 곳부터 빠지고, 같은 곳은 두 번 들어가지 않는다", () => {
  expect(addPick(["1", "2"], "3", 3)).toEqual(["1", "2", "3"]);
  expect(addPick(["1", "2", "3"], "4", 3)).toEqual(["2", "3", "4"]);
  expect(addPick(["1", "2"], "1", 3)).toEqual(["1", "2"]);
});
