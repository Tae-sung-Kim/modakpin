// 패키지에 타입이 없어 쓰는 것만 적는다
declare module "@project-osrm/osrm" {
  type TableOptions = {
    coordinates: [lng: number, lat: number][];
    sources: number[];
    destinations: number[];
    annotations: ("duration" | "distance")[];
    exclude: string[];
    generate_hints: boolean;
  };
  export type TableResult = {
    /** 초. 길이 없으면 null. [출발지][캠핑장] */
    durations: (number | null)[][];
    /** 미터 */
    distances: (number | null)[][];
    /** distance는 좌표에서 가장 가까운 도로까지의 미터 */
    destinations: { distance: number }[];
  };
  export default class OSRM {
    constructor(options: { path: string; algorithm: "MLD" });
    table(
      options: TableOptions,
      callback: (error: Error | null, result: TableResult) => void,
    ): void;
  }
}
