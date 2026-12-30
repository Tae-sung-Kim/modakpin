import type { CampFilter } from "@modakpin/types";
import { MAX_COMPARE } from "./compare.ts";
import { type From, MAX_ORIGIN_NAME, MAX_ORIGINS } from "./origins.ts";

// 동기화 job의 transform이 남기는 유형과 같다
export const CAMP_TYPES = ["일반야영장", "자동차야영장", "글램핑", "카라반", "캠프닉"];

const FLAGS = ["power", "pet", "winter"] as const;

/** 주소에 두는 화면 상태 */
export type UrlState = {
  filter: CampFilter;
  /** 비교에 담은 캠핑장 */
  compareIds: string[];
  /** 지도에서 고른 캠핑장. 고른 순서다 */
  pickIds: string[];
  from: From[];
};

function parseFilter(params: URLSearchParams): CampFilter {
  const filter: CampFilter = {};
  for (const flag of FLAGS) if (params.get(flag) === "1") filter[flag] = true;
  const types = CAMP_TYPES.filter((type) => params.getAll("type").includes(type));
  if (types.length) filter.types = types;
  return filter;
}

const readIds = (params: URLSearchParams, key: string) =>
  [...new Set(params.getAll(key))].slice(0, MAX_COMPARE);

/** "41610~민수네". 이름은 남이 만든 링크에서도 오므로 길이를 자른다. */
function parseFrom(params: URLSearchParams): From[] {
  const names = new Map<string, string>();
  for (const value of params.getAll("from")) {
    const [, code, name = ""] = value.match(/^(\d{5})(?:~(.*))?$/s) ?? [];
    if (code && !names.has(code)) names.set(code, [...name].slice(0, MAX_ORIGIN_NAME).join(""));
  }
  return [...names].map(([code, name]) => ({ code, name })).slice(0, MAX_ORIGINS);
}

/** 주소에서 화면 상태를 읽는다. 모르는 값은 무시한다. */
export const parseUrl = (params: URLSearchParams): UrlState => ({
  filter: parseFilter(params),
  compareIds: readIds(params, "compare"),
  pickIds: readIds(params, "pick"),
  from: parseFrom(params),
});

/** 화면 상태를 주소에 넣을 문자열로. 모두 비었으면 빈 문자열. */
export function toQuery({
  filter = {},
  compareIds = [],
  pickIds = [],
  from = [],
}: Partial<UrlState>) {
  const params = new URLSearchParams();
  for (const flag of FLAGS) if (filter[flag]) params.set(flag, "1");
  for (const type of filter.types ?? []) params.append("type", type);
  for (const id of compareIds) params.append("compare", id);
  for (const id of pickIds) params.append("pick", id);
  for (const { code, name } of from) params.append("from", name ? `${code}~${name}` : code);
  const query = params.toString();
  return query && `?${query}`;
}
