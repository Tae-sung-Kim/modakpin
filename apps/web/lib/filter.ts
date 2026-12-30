import type { CampFilter } from "@modakpin/types";
import { MAX_COMPARE } from "./compare.ts";

// 동기화 job의 transform이 남기는 유형과 같다
export const CAMP_TYPES = ["일반야영장", "자동차야영장", "글램핑", "카라반", "캠프닉"];

const FLAGS = ["power", "pet", "winter"] as const;

/** 주소의 조건을 읽는다. 모르는 값은 무시한다. */
export function parseFilter(params: URLSearchParams): CampFilter {
  const filter: CampFilter = {};
  for (const flag of FLAGS) if (params.get(flag) === "1") filter[flag] = true;
  const types = CAMP_TYPES.filter((type) => params.getAll("type").includes(type));
  if (types.length) filter.types = types;
  return filter;
}

const readIds = (params: URLSearchParams, key: string) =>
  [...new Set(params.getAll(key))].slice(0, MAX_COMPARE);

/** 주소에서 비교에 담은 캠핑장 id를 읽는다. */
export const parseCompare = (params: URLSearchParams) => readIds(params, "compare");

/** 주소에서 지도에서 고른 캠핑장 id를 읽는다. 고른 순서다. */
export const parsePicks = (params: URLSearchParams) => readIds(params, "pick");

/** 조건, 비교에 담은 캠핑장, 지도에서 고른 캠핑장을 주소에 넣을 문자열로. 모두 없으면 빈 문자열. */
export function toQuery(filter: CampFilter, compareIds: string[] = [], pickIds: string[] = []) {
  const params = new URLSearchParams();
  for (const flag of FLAGS) if (filter[flag]) params.set(flag, "1");
  for (const type of filter.types ?? []) params.append("type", type);
  for (const id of compareIds) params.append("compare", id);
  for (const id of pickIds) params.append("pick", id);
  const query = params.toString();
  return query && `?${query}`;
}
