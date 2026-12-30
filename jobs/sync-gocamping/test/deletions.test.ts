import { expect, test } from "vitest";
import { planDeletions } from "../src/deletions.ts";

const ids = (count: number) => Array.from({ length: count }, (_, i) => String(i));

test("응답에서 사라진 캠핑장을 지운다", () => {
  const plan = planDeletions({ receivedIds: ids(99), totalCount: 99, dbIds: ids(100) });
  expect(plan).toEqual({ ids: ["99"], skipped: null });
});

test("마지막 페이지가 비어 totalCount보다 적으면 지우지 않는다", () => {
  const plan = planDeletions({ receivedIds: ids(99), totalCount: 100, dbIds: ids(100) });
  expect(plan.ids).toEqual([]);
  expect(plan.skipped).toBeTruthy();
});

test.each([
  [89, 0],
  [90, 10],
])("DB 100건일 때 %i건을 받으면 %i건을 지운다", (count, deleted) => {
  const plan = planDeletions({ receivedIds: ids(count), totalCount: count, dbIds: ids(100) });
  expect(plan.ids).toHaveLength(deleted);
});

test("좌표가 없어 저장하지 않은 캠핑장도 응답에 있으면 지우지 않는다", () => {
  const receivedIds = [...ids(9), "no-coords"];
  const plan = planDeletions({ receivedIds, totalCount: 10, dbIds: receivedIds });
  expect(plan).toEqual({ ids: [], skipped: null });
});
