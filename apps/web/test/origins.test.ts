import { Origin } from "@modakpin/types";
import { expect, test } from "vitest";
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
