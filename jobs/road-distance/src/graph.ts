import { spawnSync } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { GRAPH } from "./paths.ts";

// 한국 도로 지도를 받아 길찾기 데이터를 만든다. 약 3분, 메모리 5GB, 디스크 2.5GB
const SOURCE = "https://download.geofabrik.de/asia/south-korea-latest.osm.pbf";

const osrm = join(dirname(createRequire(import.meta.url).resolve("@project-osrm/osrm")), "..");
const run = (tool: string, ...args: string[]) => {
  const { status, error } = spawnSync(join(osrm, "lib/binding_napi_v8", tool), args, {
    stdio: "inherit",
  });
  if (status !== 0) throw new Error(`${tool} 실패 (${error?.message ?? `종료 코드 ${status}`})`);
};

await rm(dirname(GRAPH), { recursive: true, force: true });
await mkdir(dirname(GRAPH), { recursive: true });
const pbf = GRAPH.replace(/\.osrm$/, ".osm.pbf");
const response = await fetch(SOURCE);
if (!response.ok || !response.body) throw new Error(`지도를 받지 못했습니다: ${response.status}`);
await pipeline(response.body, createWriteStream(pbf));

run("osrm-extract", "-p", join(osrm, "profiles/car.lua"), pbf);
run("osrm-partition", GRAPH);
run("osrm-customize", GRAPH);
await rm(pbf);
