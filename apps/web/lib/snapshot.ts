import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Snapshot } from "@modakpin/types";

// 빌드 때만 쓴다. 파일은 prebuild(scripts/prepare-data.ts)가 준비한다
const { camps } = Snapshot.parse(
  JSON.parse(readFileSync(join(process.cwd(), "data/camps.json"), "utf8")),
);
const byId = new Map(camps.map((camp) => [camp.id, camp]));

export const allCamps = camps;
export const getCamp = (id: string) => byId.get(id);
