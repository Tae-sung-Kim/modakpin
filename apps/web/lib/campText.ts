import type { CampSummary } from "@modakpin/types";

const UNKNOWN = "캠핑장 확인 필요";

/** 화면에 보여 줄 이용 조건. 정보가 없으면 확인이 필요하다고 알린다. */
export function campFacts({ hasPower, petAllowed, petSmallOnly, winterOpen }: CampSummary) {
  const pick = (value: boolean | null, yes: string, no: string) =>
    value === null ? UNKNOWN : value ? yes : no;
  return [
    // false는 시설 목록에 전기가 없다는 뜻일 뿐, 안 된다고 확인된 것이 아니다
    { label: "전기", value: pick(hasPower, "사용 가능", UNKNOWN) },
    {
      label: "반려견",
      value: pick(petAllowed, petSmallOnly ? "소형견만 가능" : "동반 가능", "동반 불가"),
    },
    { label: "겨울", value: pick(winterOpen, "운영", "운영 안 함") },
  ];
}

export type Located = CampSummary & { lat: number; lng: number };

/** 지도에 찍을 좌표가 있는지 */
export const isLocated = (camp: CampSummary): camp is Located =>
  camp.lat !== null && camp.lng !== null;

export const campRegion = ({ sido, sigungu }: CampSummary) =>
  [sido, sigungu].filter(Boolean).join(" ");
