import { readdirSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

// Cloudflare Workers 무료 플랜 한도 (2026-12-30 Limits 문서)
const MAX_FILES = 20_000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const FAIL_RATIO = 0.9;
// CI는 샘플 몇 곳으로 빌드하므로 실제 캠핑장 수(2026-12-30 totalCount)로 늘려 본다
const REAL_CAMP_COUNT = 3116;

/** out/ 안의 상대 경로 목록으로, 실제 캠핑장 수만큼 만들었을 때의 파일 수를 어림한다. */
export function estimateFiles(paths: string[], realCampCount: number) {
  const campPaths = paths.map((path) => path.split(sep)).filter(([top]) => top === "camp");
  const campCount = new Set(campPaths.map(([, id]) => id)).size;
  if (campCount === 0) throw new Error("out/camp에 상세 페이지가 없습니다.");
  const perCamp = campPaths.length / campCount;
  const others = paths.length - campPaths.length;
  return { perCamp, total: Math.ceil(others + perCamp * Math.max(campCount, realCampCount)) };
}

if (import.meta.main) {
  const out = resolve(import.meta.dirname, "../out");
  const files = readdirSync(out, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
  const largest = files
    .map((file) => ({ file: relative(out, file), bytes: statSync(file).size }))
    .reduce((a, b) => (b.bytes > a.bytes ? b : a));
  const { perCamp, total } = estimateFiles(
    files.map((file) => relative(out, file)),
    REAL_CAMP_COUNT,
  );

  const percent = (count: number) => `${((count / MAX_FILES) * 100).toFixed(1)}%`;
  console.log(`파일 수: ${files.length} (한도의 ${percent(files.length)})`);
  console.log(`예상 파일 수: ${total} (한도의 ${percent(total)}, 상세 페이지당 ${perCamp}개)`);
  console.log(`가장 큰 파일: ${largest.file} ${(largest.bytes / 1024).toFixed(0)}KB`);

  if (total > MAX_FILES * FAIL_RATIO || largest.bytes > MAX_FILE_BYTES) {
    console.error("Cloudflare 정적 파일 한도에 가깝습니다. PLAN.md T5-3의 대응안을 보세요.");
    process.exit(1);
  }
}
