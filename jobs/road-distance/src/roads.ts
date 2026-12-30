import type { Roads } from "@modakpin/types";
import type { TableResult } from "@project-osrm/osrm";

/**
 * 도로가 이보다 멀면 그 거리는 믿지 않는다.
 * 다리 없는 섬은 바다 건너 육지 도로에 붙어 버린다(여수 개도, 사천 신수도).
 */
export const MAX_ROAD_GAP_M = 1500;

/** 계산 결과에서 출발지 하나의 [km, 분]을 뽑는다. 차로만 갈 수 없거나 믿을 수 없으면 null. */
export function toRoads(ids: string[], table: TableResult, origin: number): Roads {
  return Object.fromEntries(
    ids.map((id, camp) => {
      const meters = table.distances[origin]?.[camp];
      const seconds = table.durations[origin]?.[camp];
      const gap = table.destinations[camp]?.distance;
      if (meters === undefined || seconds === undefined || gap === undefined) {
        throw new Error(`계산 결과에 ${id}가 없습니다.`);
      }
      const known = meters !== null && seconds !== null && gap <= MAX_ROAD_GAP_M;
      return [id, known ? [Math.round(meters / 1000), Math.round(seconds / 60)] : null];
    }),
  );
}
