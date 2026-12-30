import { createWriteStream } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { dirname } from "node:path";
import { pipeline } from "node:stream/promises";
import { GRAPH } from "./paths.ts";
import { CAR_PROFILE, runTool } from "./tool.ts";

// 한국 도로 지도를 받아 길찾기 데이터를 만든다. 약 3분, 메모리 5GB, 디스크 2.5GB
const SOURCE = "https://download.geofabrik.de/asia/south-korea-latest.osm.pbf";

await rm(dirname(GRAPH), { recursive: true, force: true });
await mkdir(dirname(GRAPH), { recursive: true });
const pbf = GRAPH.replace(/\.osrm$/, ".osm.pbf");
const response = await fetch(SOURCE);
if (!response.ok || !response.body) throw new Error(`지도를 받지 못했습니다: ${response.status}`);
await pipeline(response.body, createWriteStream(pbf));

runTool("osrm-extract", "-p", CAR_PROFILE, pbf);
runTool("osrm-partition", GRAPH);
runTool("osrm-customize", GRAPH);
await rm(pbf);
