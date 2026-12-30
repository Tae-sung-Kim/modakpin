import { camps, type Db } from "@modakpin/db";
import { getTableColumns, inArray, type SQL, sql } from "drizzle-orm";
import type { CampRow } from "./transform.ts";

const BATCH_SIZE = 500;

// id 말고 모든 컬럼을 새 값으로 덮어쓴다
const overwrite: Record<string, SQL> = {};
for (const [key, column] of Object.entries(getTableColumns(camps))) {
  if (key !== "id") overwrite[key] = sql`excluded.${sql.identifier(column.name)}`;
}

export async function listCampIds(db: Db) {
  const rows = await db.select({ id: camps.id }).from(camps);
  return rows.map((row) => row.id);
}

export async function upsertCamps(db: Db, rows: CampRow[]) {
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    await db
      .insert(camps)
      .values(rows.slice(i, i + BATCH_SIZE))
      .onConflictDoUpdate({ target: camps.id, set: overwrite });
  }
}

export async function deleteCamps(db: Db, ids: string[]) {
  if (ids.length) await db.delete(camps).where(inArray(camps.id, ids));
}
