import { createDb } from "@modakpin/db";
import { planDeletions } from "./deletions.ts";
import { fetchAllCamps } from "./fetch.ts";
import { transform } from "./transform.ts";
import { deleteCamps, listCampIds, upsertCamps } from "./upsert.ts";

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} 환경 변수가 필요합니다.`);
  return value;
}

const db = createDb(requireEnv("DATABASE_URL"));
const { items, totalCount } = await fetchAllCamps(requireEnv("GOCAMPING_SERVICE_KEY"));
const rows = items.map(transform).filter((row) => row !== null);

const dbIds = await listCampIds(db);
const deletions = planDeletions({
  receivedIds: items.map((item) => item.contentId),
  totalCount,
  dbIds,
});

await upsertCamps(db, rows);
await deleteCamps(db, deletions.ids);

if (deletions.skipped) console.warn(`삭제를 건너뜀: ${deletions.skipped}`);
const existing = new Set(dbIds);
const updated = rows.filter((row) => existing.has(row.id)).length;
console.log(
  `총 ${totalCount} / 신규 ${rows.length - updated} / 갱신 ${updated} / 삭제 ${deletions.ids.length} / 좌표 없어 스킵 ${items.length - rows.length}`,
);
