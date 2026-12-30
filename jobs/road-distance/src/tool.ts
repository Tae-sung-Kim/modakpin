import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const osrm = join(dirname(createRequire(import.meta.url).resolve("@project-osrm/osrm")), "..");

export const CAR_PROFILE = join(osrm, "profiles/car.lua");

/** OSRM 명령을 실행한다. 실패하면 멈춘다. */
export function runTool(tool: string, ...args: string[]) {
  const { status, error } = spawnSync(join(osrm, "lib/binding_napi_v8", tool), args, {
    stdio: "inherit",
  });
  if (status !== 0) throw new Error(`${tool} 실패 (${error?.message ?? `종료 코드 ${status}`})`);
}
