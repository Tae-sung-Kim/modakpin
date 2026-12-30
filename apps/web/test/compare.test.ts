import type { CampSummary } from "@modakpin/types";
import { expect, test } from "vitest";
import sample from "../data/camps.sample.json";
import { addPick, compareRows } from "../lib/compare.ts";
import { chooseOrigins } from "../lib/origins.ts";
import origins from "../public/origins.json";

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

test("모두 같은 줄을 알려 준다", () => {
  const rows = compareRows([base, { ...base, petAllowed: true }]);
  const row = (label: string) => rows.find((r) => r.label === label);
  expect(row("전기")?.same).toBe(true);
  expect(row("반려견")?.same).toBe(false);
});

test("고른 목록이 넘치면 먼저 고른 곳부터 빠지고, 같은 곳은 두 번 들어가지 않는다", () => {
  expect(addPick(["1", "2"], "3", 3)).toEqual(["1", "2", "3"]);
  expect(addPick(["1", "2", "3"], "4", 3)).toEqual(["2", "3", "4"]);
  expect(addPick(["1", "2"], "1", 3)).toEqual(["1", "2"]);
});

test("출발지마다 거리와 시간을, 두 곳부터는 제일 오래 걸리는 시간을 넣는다", () => {
  const camps = [
    { ...base, id: "a" },
    { ...base, id: "b" },
    { ...base, id: "c", lat: null, lng: null },
  ];
  // 이름이 다른 줄("전기")과 같아도 섞이지 않는다
  const from = chooseOrigins(
    [
      { code: "41610", name: "전기" },
      { code: "30170", name: "" },
    ],
    origins,
  );
  const roads = [
    { a: [62, 65], b: [41, 50] },
    { a: [120, 100], b: null },
  ] as never;
  const rows = compareRows(camps, from, roads);
  const values = (id: string) => rows.find((row) => row.id === id)?.values;
  expect(values("41610")).toEqual(["62km · 1시간 5분", "41km · 50분", "캠핑장 확인 필요"]);
  expect(values("30170")?.[1]).toMatch(/^도로 거리를 알 수 없음 \(직선 \d+km\)$/);
  expect(values("longest")).toEqual(["1시간 40분", "알 수 없음", "알 수 없음"]);
  expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);

  const one = compareRows(camps, from.slice(0, 1), null);
  expect(one[0]?.values).toEqual(["불러오는 중", "불러오는 중", "불러오는 중"]);
  expect(one.some((row) => row.id === "longest")).toBe(false);
});
