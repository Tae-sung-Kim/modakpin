import { transform } from "@modakpin/sync-gocamping/transform";
import { Snapshot } from "@modakpin/types";
import { expect, test } from "vitest";
import source from "../../sync-gocamping/test/fixtures/basedList.sample.json";
import { createSnapshot, summaryGzipSize } from "../src/snapshot.ts";

const rows = source.response.body.items.item.slice(0, 5).map(transform);
const sample = createSnapshot(rows, new Date("2026-12-30T00:00:00Z"));

// 파일이 없으면 만들고, 있으면 비교한다. 바꿔야 하면 vitest -u
test("샘플 스냅샷이 transform 결과와 같고 zod 검증을 통과한다", async () => {
  const json = `${JSON.stringify(sample, null, 2)}\n`;
  await expect(json).toMatchFileSnapshot("./fixtures/camps.sample.json");
  expect(Snapshot.parse(JSON.parse(json)).camps).toHaveLength(5);
});

test("원본과 동기화용 필드는 내보내지 않는다", () => {
  expect(sample.camps[0]).not.toHaveProperty("raw");
  expect(sample.camps[0]).not.toHaveProperty("sourceModifiedAt");
});

test("캠핑장이 없거나 값이 잘못되면 에러를 던진다", () => {
  expect(() => createSnapshot([], new Date())).toThrow("0건");
  expect(() => createSnapshot([{ ...rows[0], lat: null }], new Date())).toThrow();
});

test("요약 목록의 gzip 크기를 잰다", () => {
  expect(summaryGzipSize(sample)).toBeGreaterThan(0);
});
