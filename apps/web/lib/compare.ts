import { distanceKm } from "@modakpin/camp-data";
import type { CampSummary } from "@modakpin/types";
import { campFacts, campRegion } from "./campText.ts";

export const MAX_COMPARE = 4;

/** 새로 담을 수 있는 개수. 휴대폰은 화면이 좁아 3곳까지다. 받은 링크는 4곳도 보여 준다. */
export const compareLimit = () => (window.innerWidth < 640 ? 3 : MAX_COMPARE);

type Origin = { lat: number; lng: number };

/** 비교표의 줄. 시설은 담은 캠핑장 중 한 곳이라도 있는 것만 보여 준다. */
export function compareRows(camps: CampSummary[], origin?: Origin | null) {
  const facts = camps.map(campFacts);
  // 전기는 이용 조건 줄에 이미 있다
  const facilities = [...new Set(camps.flatMap((camp) => camp.facilities))].filter(
    (name) => name !== "전기",
  );
  const distance = ({ lat, lng }: CampSummary) =>
    origin && lat !== null && lng !== null
      ? `${distanceKm(origin, { lat, lng }).toFixed(0)}km`
      : "-";
  return [
    ...(origin ? [{ label: "내 위치에서", values: camps.map(distance) }] : []),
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
  ].map((row) => ({ ...row, same: new Set(row.values).size === 1 }));
}

/** 지도에서 고른 목록에 더한다. 이미 있으면 그대로, 넘치면 먼저 고른 곳부터 뺀다. */
export const addPick = (ids: string[], id: string, limit: number) =>
  ids.includes(id) ? ids : [...ids, id].slice(-limit);
