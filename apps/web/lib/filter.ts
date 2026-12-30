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

/** 주소에서 비교에 담은 캠핑장 id를 읽는다. */
export const parseCompare = (params: URLSearchParams) =>
  [...new Set(params.getAll("compare"))].slice(0, MAX_COMPARE);

/** 조건과 비교에 담은 캠핑장을 주소에 넣을 문자열로. 둘 다 없으면 빈 문자열. */
export function toQuery(filter: CampFilter, compareIds: string[] = []) {
  const params = new URLSearchParams();
  for (const flag of FLAGS) if (filter[flag]) params.set(flag, "1");
  for (const type of filter.types ?? []) params.append("type", type);
  for (const id of compareIds) params.append("compare", id);
  const query = params.toString();
  return query && `?${query}`;
}
