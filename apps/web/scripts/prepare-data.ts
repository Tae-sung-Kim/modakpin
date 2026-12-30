import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { CampSummary, Snapshot } from "@modakpin/types";

const root = resolve(import.meta.dirname, "..");
const snapshotPath = resolve(root, "data/camps.json");

if (!existsSync(snapshotPath)) {
  copyFileSync(resolve(root, "data/camps.sample.json"), snapshotPath);
  console.warn("data/camps.json이 없어 샘플 스냅샷을 씁니다.");
}

// 브라우저에는 지도와 검색에 필요한 요약 필드만 보낸다
const { camps } = Snapshot.parse(JSON.parse(readFileSync(snapshotPath, "utf8")));
const summaries = camps.map((camp) => CampSummary.parse(camp));
writeFileSync(resolve(root, "public/camps.json"), JSON.stringify(summaries));
console.log(`public/camps.json: ${summaries.length}건`);
