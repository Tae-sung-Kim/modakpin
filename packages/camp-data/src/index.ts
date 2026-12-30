import type { CampFilter, CampSummary, Origin, Roads } from "@modakpin/types";

async function loadJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}을 불러오지 못했습니다 (HTTP ${res.status}).`);
  return res.json();
}

/** 전 캠핑장 목록을 받는다. web은 "", app은 사이트 주소를 넘긴다. */
export const loadCamps = (baseUrl: string) => loadJson<CampSummary[]>(`${baseUrl}/camps.json`);

/** 출발지로 고를 수 있는 시·군·구 목록을 받는다. */
export const loadOrigins = (baseUrl: string) => loadJson<Origin[]>(`${baseUrl}/origins.json`);

/** 출발지 하나에서 전 캠핑장까지의 도로 거리와 시간을 받는다. */
export const loadRoads = (baseUrl: string, code: string) =>
  loadJson<Roads>(`${baseUrl}/road/${code}.json`);

/** 켜진 조건을 모두 만족하는 캠핑장. 정보 없음(null)은 빠진다. types는 하나만 맞아도 된다. */
export function filterCamps(camps: CampSummary[], { power, pet, winter, types }: CampFilter) {
  return camps.filter(
    (camp) =>
      (!power || camp.hasPower) &&
      (!pet || camp.petAllowed) &&
      (!winter || camp.winterOpen) &&
      (!types?.length || types.some((type) => camp.types.includes(type))),
  );
}

type Point = { lat: number; lng: number };
export type NearbyCamp = CampSummary & Point & { distanceKm: number };

const EARTH_RADIUS_KM = 6371;
const toRad = (degree: number) => (degree * Math.PI) / 180;

/** 두 지점의 직선거리(하버사인 공식). */
export function distanceKm(a: Point, b: Point) {
  const h =
    Math.sin(toRad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lng - a.lng) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** 반경 안의 캠핑장을 가까운 순으로. 좌표가 없는 캠핑장은 빠진다. */
export function findCampsNear(
  camps: CampSummary[],
  { radiusKm, ...center }: Point & { radiusKm: number },
): NearbyCamp[] {
  return camps
    .flatMap((camp) => {
      const { lat, lng } = camp;
      if (lat === null || lng === null) return [];
      return [{ ...camp, lat, lng, distanceKm: distanceKm(center, { lat, lng }) }];
    })
    .filter((camp) => camp.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

// 데이터의 시도 이름에 들어 있지 않은 줄임말과 옛 이름
const SIDO_ALIASES: Record<string, string> = {
  강원도: "강원특별자치도",
  전라북도: "전북특별자치도",
  전라남도: "전남광주통합특별시",
  제주도: "제주특별자치도",
  충북: "충청북도",
  충남: "충청남도",
  경북: "경상북도",
  경남: "경상남도",
};

const toWords = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

const matches = (words: string[], target: string, sido: string | null | undefined) =>
  words.every((word) => target.toLowerCase().includes(word) || SIDO_ALIASES[word] === sido);

/** 이름·시도·시군구에 모든 단어가 들어 있는 캠핑장. 빈 검색어는 결과가 없다. */
export function searchCamps(camps: CampSummary[], text: string) {
  const words = toWords(text);
  if (words.length === 0) return [];
  return camps.filter((camp) =>
    matches(words, [camp.name, camp.sido, camp.sigungu].join(" "), camp.sido),
  );
}

/** 모든 단어가 들어 있는 시·군·구. "광주"는 시도 이름보다 "광주시"가 먼저 나온다. */
export function searchOrigins(origins: Origin[], text: string) {
  const words = toWords(text);
  const last = words.at(-1);
  if (!last) return [];
  const rank = ({ name }: Origin) => (name.split(" ").at(-1)?.startsWith(last) ? 0 : 1);
  return origins
    .filter(({ name }) => matches(words, name, name.split(" ")[0]))
    .sort((a, b) => rank(a) - rank(b));
}

/** 직선으로 가장 가까운 시·군·구청 */
export const nearestOrigin = (origins: Origin[], point: Point) =>
  origins.reduce<Origin | undefined>(
    (best, origin) =>
      best && distanceKm(best, point) <= distanceKm(origin, point) ? best : origin,
    undefined,
  );

/** [km, 분]. 도로 거리를 알 수 없으면 null */
export type Road = Roads[string];
/** roads는 출발지 순서와 같다. */
export type RankedCamp = { camp: CampSummary; roads: Road[] };

/**
 * 제일 오래 걸리는 사람의 시간이 짧은 순, 같으면 시간 합이 짧은 순. 휴장은 뺀다.
 * 한 명이라도 거리를 모르면 맨 뒤에 둔다.
 */
export function rankCamps(camps: CampSummary[], roadsByOrigin: Roads[]): RankedCamp[] {
  return camps
    .filter((camp) => !camp.suspended)
    .map((camp) => {
      const roads = roadsByOrigin.map((byCamp) => byCamp[camp.id] ?? null);
      const minutes = roads.map((road) => road?.[1] ?? Number.POSITIVE_INFINITY);
      const total = minutes.reduce((sum, value) => sum + value, 0);
      return { camp, roads, longest: Math.max(...minutes), total };
    })
    .sort((a, b) =>
      // 무한대끼리 빼면 NaN이라 먼저 같은지 본다
      a.longest === b.longest
        ? a.total === b.total
          ? 0
          : a.total - b.total
        : a.longest - b.longest,
    )
    .map(({ camp, roads }) => ({ camp, roads }));
}
