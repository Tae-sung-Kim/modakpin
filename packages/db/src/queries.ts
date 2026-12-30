import { getTableColumns } from "drizzle-orm";
import type { Db } from "./client.ts";
import { camps } from "./schema.ts";

/** 원본(raw)을 뺀 전 캠핑장. 결과가 매번 같은 순서가 되도록 id로 정렬한다. */
export function listAllCamps(db: Db) {
  const { raw: _raw, ...columns } = getTableColumns(camps);
  return db.select(columns).from(camps).orderBy(camps.id);
}
