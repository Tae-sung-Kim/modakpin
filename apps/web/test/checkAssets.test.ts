import { join } from "node:path";
import { expect, test } from "vitest";
import { estimateFiles } from "../scripts/check-assets.ts";

const paths = [
  "index.html",
  "camps.json",
  join("camp", "1", "index.html"),
  join("camp", "1", "index.txt"),
  join("camp", "2", "index.html"),
  join("camp", "2", "index.txt"),
];

test("상세 페이지당 파일 수에 실제 캠핑장 수를 곱한다", () => {
  expect(estimateFiles(paths, 100)).toEqual({ perCamp: 2, total: 202 });
});

test("이미 더 많이 만들었으면 실제 수를 쓴다", () => {
  expect(estimateFiles(paths, 1).total).toBe(6);
});
