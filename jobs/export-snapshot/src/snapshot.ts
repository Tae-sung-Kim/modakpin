import { gzipSync } from "node:zlib";
import { CampSummary, Snapshot } from "@modakpin/types";

/** 행을 검증해 스냅샷으로 만든다. 스키마에 없는 컬럼은 zod가 뺀다. */
export function createSnapshot(rows: unknown[], generatedAt: Date): Snapshot {
  // 빈 스냅샷으로 배포하면 모든 상세 페이지가 사라진다
  if (rows.length === 0) throw new Error("캠핑장이 0건이라 스냅샷을 만들지 않습니다.");
  return Snapshot.parse({ generatedAt: generatedAt.toISOString(), camps: rows });
}

/** 브라우저가 받을 /camps.json의 gzip 크기(바이트). */
export function summaryGzipSize({ camps }: Snapshot) {
  return gzipSync(JSON.stringify(camps.map((camp) => CampSummary.parse(camp)))).length;
}
