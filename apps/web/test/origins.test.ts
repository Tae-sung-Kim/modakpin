import { Origin } from "@modakpin/types";
import { expect, test } from "vitest";
import { chooseOrigins, timeText } from "../lib/origins.ts";
import json from "../public/origins.json" with { type: "json" };

const origins = Origin.array().parse(json);
const find = (name: string) => origins.filter((origin) => origin.name === name);

test("전국 시·군·자치구가 한 번씩 있다", () => {
  // 시·군·자치구 227 + 세종 + 제주시·서귀포시 (법정동코드 2026-12-28)
  expect(origins).toHaveLength(230);
  expect(new Set(origins.map(({ code }) => code)).size).toBe(230);
  expect(new Set(origins.map(({ name }) => name)).size).toBe(230);
  for (const name of ["세종특별자치시", "제주특별자치도 제주시", "제주특별자치도 서귀포시"]) {
    expect(find(name)).toHaveLength(1);
  }
});

test("이름이 비슷한 곳도 시도로 구분된다", () => {
  const [gwangju] = find("경기도 광주시");
  const [gwangsan] = find("전남광주통합특별시 광산구");
  expect(gwangju?.lat).toBeGreaterThan(37);
  expect(gwangsan?.lat).toBeLessThan(36);
});

test("이름이 없으면 번호를 붙이고, 모르는 코드는 버린다", () => {
  const chosen = chooseOrigins(
    [
      { code: "99999", name: "없는 곳" },
      { code: "41610", name: "민수네" },
      { code: "36110", name: " " },
    ],
    origins,
  );
  expect(chosen.map(({ name, label }) => [name, label])).toEqual([
    ["경기도 광주시", "민수네"],
    ["세종특별자치시", "출발지 2"],
  ]);
  expect(chosen[0]?.icon).not.toBe(chosen[1]?.icon);
});

test("분을 시간으로 읽기 쉽게 쓴다", () => {
  expect([0, 50, 60, 125].map(timeText)).toEqual(["0분", "50분", "1시간", "2시간 5분"]);
});
