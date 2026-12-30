import { camps, createDb } from "@modakpin/db";
import { like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { type RawCamp, transform } from "../../src/transform.ts";
import { deleteCamps, listCampIds, upsertCamps } from "../../src/upsert.ts";
import sample from "../fixtures/basedList.sample.json";

const url = process.env.DATABASE_URL;
if (!url && process.env.npm_lifecycle_event === "test:db") {
  throw new Error("DATABASE_URL이 없어 DB 테스트를 할 수 없습니다.");
}

// 실제 캠핑장 행을 건드리지 않게 따로 쓰는 id
const items: RawCamp[] = sample.response.body.items.item;
const rows = items
  .map((item) => transform({ ...item, contentId: `test-${item.contentId}` }))
  .filter((row) => row !== null);
const testIds = rows.map((row) => row.id).sort();

describe.skipIf(!url)("camps 저장", () => {
  const db = createDb(url ?? "postgresql://skip:skip@skip.invalid/skip");
  const readTestRows = () =>
    db.select().from(camps).where(like(camps.id, "test-%")).orderBy(camps.id);
  const clean = () => deleteCamps(db, testIds);
  beforeAll(clean);
  afterAll(clean);

  test("같은 데이터를 두 번 저장해도 행 수와 id가 그대로이고 값은 갱신된다", async () => {
    await upsertCamps(db, rows);
    expect((await readTestRows()).map((row) => row.id).sort()).toEqual(testIds);

    await upsertCamps(
      db,
      rows.map((row) => ({ ...row, name: `${row.name} 수정` })),
    );
    const saved = await readTestRows();
    expect(saved.map((row) => row.id).sort()).toEqual(testIds);
    expect(saved.every((row) => row.name.endsWith(" 수정"))).toBe(true);
  });

  test("고른 id만 지운다", async () => {
    await upsertCamps(db, rows);
    const before = await listCampIds(db);
    const target = testIds[0] as string;
    await deleteCamps(db, [target]);
    expect((await listCampIds(db)).sort()).toEqual(before.filter((id) => id !== target).sort());
  });
});
