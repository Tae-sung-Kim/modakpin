import { camps, createDb, listAllCamps } from "@modakpin/db";
import { describe, expect, test } from "vitest";
import { createSnapshot } from "../../src/snapshot.ts";

const url = process.env.DATABASE_URL;
if (!url && process.env.npm_lifecycle_event === "test:db") {
  throw new Error("DATABASE_URL이 없어 DB 테스트를 할 수 없습니다.");
}

describe.skipIf(!url)("DB 스냅샷", () => {
  test("스냅샷의 캠핑장 수가 DB 행 수와 같다", async () => {
    const db = createDb(url ?? "");
    const snapshot = createSnapshot(await listAllCamps(db), new Date());
    expect(snapshot.camps).toHaveLength(await db.$count(camps));
  });
});
