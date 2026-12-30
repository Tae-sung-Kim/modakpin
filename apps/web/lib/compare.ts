import type { CampSummary, Roads } from "@modakpin/types";
import { campFacts, campRegion } from "./campText.ts";
import { type ChosenOrigin, roadText, timeText } from "./origins.ts";

export const MAX_COMPARE = 4;

/** 새로 담을 수 있는 개수. 휴대폰은 화면이 좁아 3곳까지다. 받은 링크는 4곳도 보여 준다. */
export const compareLimit = () => (window.innerWidth < 640 ? 3 : MAX_COMPARE);

/** 출발지별 거리와 시간. roads가 null이면 아직 받는 중이다. */
function roadRows(camps: CampSummary[], origins: ChosenOrigin[], roads: Roads[] | null) {
  const road = (camp: CampSummary, index: number) => roads?.[index]?.[camp.id] ?? null;
  const longest = (camp: CampSummary) => {
    const minutes = origins.map((_, index) => road(camp, index)?.[1] ?? Number.POSITIVE_INFINITY);
    const max = Math.max(...minutes);
    return Number.isFinite(max) ? timeText(max) : "알 수 없음";
  };
  const values = (value: (camp: CampSummary) => string) =>
    camps.map((camp) => (roads ? value(camp) : "불러오는 중"));
  return [
    ...origins.map((origin, index) => ({
      // 직접 붙인 이름은 다른 줄의 이름과 같을 수 있다
      id: origin.code,
      label: origin.label,
      values: values((camp) => roadText(road(camp, index), origin, camp)),
    })),
    ...(origins.length > 1
      ? [{ id: "longest", label: "제일 오래 걸리는 사람", values: values(longest) }]
      : []),
  ];
}

/** 비교표의 줄. 시설은 담은 캠핑장 중 한 곳이라도 있는 것만 보여 준다. */
export function compareRows(
  camps: CampSummary[],
  origins: ChosenOrigin[] = [],
  roads: Roads[] | null = null,
) {
  const facts = camps.map(campFacts);
  // 전기는 이용 조건 줄에 이미 있다
  const facilities = [...new Set(camps.flatMap((camp) => camp.facilities))].filter(
    (name) => name !== "전기",
  );
  return [
    ...roadRows(camps, origins, roads),
    { label: "운영", values: camps.map((camp) => (camp.suspended ? "휴장" : "운영 중")) },
    { label: "지역", values: camps.map((camp) => campRegion(camp) || "-") },
    { label: "유형", values: camps.map((camp) => camp.types.join(", ") || "-") },
    ...(facts[0] ?? []).map(({ label }, row) => ({
      label,
      values: facts.map((fact) => fact[row]?.value ?? "-"),
    })),
    ...facilities.map((name) => ({
      label: name.replace(".", "·"),
      values: camps.map((camp) => (camp.facilities.includes(name) ? "있음" : "-")),
    })),
  ].map((row) => ({ id: row.label, ...row, same: new Set(row.values).size === 1 }));
}

/** 지도에서 고른 목록에 더한다. 이미 있으면 그대로, 넘치면 먼저 고른 곳부터 뺀다. */
export const addPick = (ids: string[], id: string, limit: number) =>
  ids.includes(id) ? ids : [...ids, id].slice(-limit);
