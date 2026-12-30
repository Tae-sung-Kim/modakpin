import type { CampDetail } from "@modakpin/types";

const byName = (a: string, b: string) => a.localeCompare(b, "ko");

function groupBy(camps: CampDetail[], key: (camp: CampDetail) => string | null) {
  const groups = new Map<string, CampDetail[]>();
  for (const camp of camps) {
    const name = key(camp);
    if (name) groups.set(name, [...(groups.get(name) ?? []), camp]);
  }
  return [...groups].sort(([a], [b]) => byName(a, b));
}

/** 시도별 캠핑장. 시도를 모르는 곳은 빠진다. */
export const groupBySido = (camps: CampDetail[]) => groupBy(camps, (camp) => camp.sido);

/** 한 시도의 캠핑장을 시군구별, 이름순으로. */
export const groupBySigungu = (camps: CampDetail[]) =>
  groupBy(
    [...camps].sort((a, b) => byName(a.name, b.name)),
    (camp) => camp.sigungu ?? "시군구 정보 없음",
  );

export const regionPath = (sido: string) => `/region/${encodeURIComponent(sido)}/`;
