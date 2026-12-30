import { distanceKm, type Road } from "@modakpin/camp-data";
import type { CampSummary, Origin } from "@modakpin/types";
import { isLocated } from "./campText.ts";

export const MAX_ORIGINS = 4;
export const MAX_ORIGIN_NAME = 10;

/** 고른 출발지. name은 직접 붙인 이름이고, 없으면 "출발지 1"처럼 보인다. */
export type From = { code: string; name: string };

// 캠핑장 핀의 주황, 남색과 구분되는 색
const COLORS = ["#1b7f4b", "#7b3fb5", "#1769c2", "#b8327a"];

/** 집 모양 그림. 지도 핀과 범례가 같이 쓴다. */
const houseIcon = (color = "") =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><path d="M18 3 34 17H29V32H7V17H2Z" fill="${color}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`,
  )}`;

export type ChosenOrigin = Origin & { label: string; icon: string };

/** 고른 출발지에 위치, 보일 이름, 그림을 붙인다. 목록에 없는 코드는 버린다. */
export function chooseOrigins(from: From[], origins: Origin[]): ChosenOrigin[] {
  return from
    .flatMap(({ code, name }) => {
      const origin = origins.find((candidate) => candidate.code === code);
      return origin ? [{ origin, name }] : [];
    })
    .map(({ origin, name }, index) => ({
      ...origin,
      label: name.trim() || `출발지 ${index + 1}`,
      icon: houseIcon(COLORS[index]),
    }));
}

/** 65 → "1시간 5분" */
export const timeText = (minutes: number) =>
  [
    minutes >= 60 && `${Math.floor(minutes / 60)}시간`,
    (minutes % 60 || minutes === 0) && `${minutes % 60}분`,
  ]
    .filter(Boolean)
    .join(" ");

/** "62km · 1시간 5분". 도로 거리를 모르면 직선거리임을 밝혀 쓴다. */
export function roadText(road: Road, origin: Origin, camp: CampSummary) {
  if (road) return `${road[0]}km · ${timeText(road[1])}`;
  if (!isLocated(camp)) return "캠핑장 확인 필요";
  return `도로 거리를 알 수 없음 (직선 ${Math.round(distanceKm(origin, camp))}km)`;
}
