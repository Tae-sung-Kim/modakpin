import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { Origin, Roads, Snapshot } from "@modakpin/types";
import OSRM, { type TableResult } from "@project-osrm/osrm";
import { GRAPH, WEB } from "./paths.ts";
import { MAX_ROAD_GAP_M, toRoads } from "./roads.ts";

const readJson = async (path: string) => JSON.parse(await readFile(join(WEB, path), "utf8"));

const origins = Origin.array().parse(await readJson("public/origins.json"));
const { camps } = Snapshot.parse(await readJson("data/camps.json"));
const points = camps.flatMap(({ id, name, lat, lng }) =>
  lat === null || lng === null ? [] : [{ id, name, lat, lng }],
);

const osrm = new OSRM({ path: GRAPH, algorithm: "MLD" });
const table = await new Promise<TableResult>((resolve, reject) =>
  osrm.table(
    {
      coordinates: [...origins, ...points].map(({ lng, lat }) => [lng, lat]),
      sources: origins.map((_, index) => index),
      destinations: points.map((_, index) => origins.length + index),
      annotations: ["duration", "distance"],
      exclude: ["ferry"],
      generate_hints: false,
    },
    (error, result) => (error ? reject(error) : resolve(result)),
  ),
);

// 없어진 출발지의 파일이 남지 않게 새로 만든다
const output = join(WEB, "public/road");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const ids = points.map(({ id }) => id);
let largest = 0;
for (const [index, { code }] of origins.entries()) {
  const json = JSON.stringify(Roads.parse(toRoads(ids, table, index)));
  largest = Math.max(largest, gzipSync(json).length);
  await writeFile(join(output, `${code}.json`), json);
}
console.log(`출발지 ${origins.length}곳 × 캠핑장 ${points.length}곳 저장: ${output}`);
console.log(`가장 큰 파일: gzip ${(largest / 1024).toFixed(1)}KB`);

const far = points
  .map(({ id, name }, index) => ({ id, name, gap: table.destinations[index]?.distance ?? 0 }))
  .filter(({ gap }) => gap > 1000)
  .sort((a, b) => b.gap - a.gap);
console.log(
  `도로에서 1km 넘게 떨어진 캠핑장 ${far.length}곳 (${MAX_ROAD_GAP_M}m 초과는 거리 없음)`,
);
for (const { id, name, gap } of far) console.log(`  ${id} ${name}: ${Math.round(gap)}m`);
