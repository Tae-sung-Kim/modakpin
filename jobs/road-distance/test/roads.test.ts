import { expect, test } from "vitest";
import { MAX_ROAD_GAP_M, toRoads } from "../src/roads.ts";

const table = {
  distances: [
    [62_400, null, 41_500],
    [500, 9_000, 9_000],
  ],
  durations: [
    [3_890, null, 3_000],
    [40, 600, 600],
  ],
  destinations: [{ distance: 10 }, { distance: 10 }, { distance: MAX_ROAD_GAP_M + 1 }],
};

test("미터와 초를 km와 분으로 반올림한다", () => {
  expect(toRoads(["a", "b", "c"], table, 0).a).toEqual([62, 65]);
  expect(toRoads(["a", "b", "c"], table, 1).a).toEqual([1, 1]);
});

test("길이 없거나, 도로가 너무 멀어 믿을 수 없으면 null이다", () => {
  expect(toRoads(["a", "b", "c"], table, 0)).toMatchObject({ b: null, c: null });
  expect(toRoads(["a", "b", "c"], table, 1)).toMatchObject({ b: [9, 10], c: null });
});

test("계산 결과가 모자라면 멈춘다", () => {
  expect(() => toRoads(["a", "b", "c", "d"], table, 0)).toThrow("d");
});
