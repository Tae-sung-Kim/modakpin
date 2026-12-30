import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createDb, listAllCamps } from "@modakpin/db";
import { createSnapshot, summaryGzipSize } from "./snapshot.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL 환경 변수가 필요합니다.");

const output = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(import.meta.dirname, "../../../apps/web/data/camps.json");

const snapshot = createSnapshot(await listAllCamps(createDb(databaseUrl)), new Date());
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify(snapshot));

const sizeKb = (summaryGzipSize(snapshot) / 1024).toFixed(1);
console.log(`${snapshot.camps.length}건 저장: ${output}`);
console.log(`/camps.json 예상 크기: gzip ${sizeKb}KB (상한 500KB)`);
