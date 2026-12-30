import type { CampSummary } from "@modakpin/types";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  filterCamps,
  findCampsNear,
  loadCamps,
  nearestOrigin,
  rankCamps,
  searchCamps,
  searchOrigins,
} from "../src/index";

const camp = (id: string, patch: Partial<CampSummary> = {}): CampSummary => ({
  id,
  name: `캠핑장 ${id}`,
  lat: 37.5665,
  lng: 126.978,
  sido: "서울특별시",
  sigungu: "중구",
  types: ["일반야영장"],
  hasPower: null,
  petAllowed: null,
  petSmallOnly: false,
  winterOpen: null,
  suspended: false,
  facilities: [],
  thumbnail: null,
  ...patch,
});
const ids = (camps: CampSummary[]) => camps.map((c) => c.id);

describe("filterCamps", () => {
  const camps = [
    camp("all", {
      hasPower: true,
      petAllowed: true,
      winterOpen: true,
      types: ["글램핑", "카라반"],
    }),
    camp("power", { hasPower: true, petAllowed: false }),
    camp("unknown"),
  ];

  test.each([
    ["조건 없음", {}, ["all", "power", "unknown"]],
    ["꺼진 조건은 무시", { power: false, types: [] }, ["all", "power", "unknown"]],
    ["전기", { power: true }, ["all", "power"]],
    ["전기 + 반려견", { power: true, pet: true }, ["all"]],
    ["겨울", { winter: true }, ["all"]],
    ["유형은 하나만 맞아도 됨", { types: ["카라반", "일반야영장"] }, ["all", "power", "unknown"]],
    ["유형 + 전기", { types: ["일반야영장"], power: true }, ["power"]],
  ])("%s", (_name, filter, expected) => {
    expect(ids(filterCamps(camps, filter))).toEqual(expected);
  });
});

describe("findCampsNear", () => {
  const seoul = { lat: 37.5665, lng: 126.978 };
  const busan = camp("busan", { lat: 35.1796, lng: 129.0756 });
  const camps = [busan, camp("no-coords", { lat: null, lng: null }), camp("seoul")];

  test("서울과 부산 사이는 약 325km다", () => {
    const [result] = findCampsNear([busan], { ...seoul, radiusKm: 1000 });
    expect(result?.distanceKm).toBeCloseTo(325, -1);
  });

  test("가까운 순으로 정렬하고 좌표가 없으면 뺀다", () => {
    expect(ids(findCampsNear(camps, { ...seoul, radiusKm: 1000 }))).toEqual(["seoul", "busan"]);
  });

  test("반경 경계는 포함하고 바로 밖은 뺀다", () => {
    const distance = findCampsNear([busan], { ...seoul, radiusKm: 1000 })[0]?.distanceKm ?? 0;
    expect(findCampsNear([busan], { ...seoul, radiusKm: distance })).toHaveLength(1);
    expect(findCampsNear([busan], { ...seoul, radiusKm: distance - 0.001 })).toHaveLength(0);
  });
});

describe("searchCamps", () => {
  const camps = [
    camp("1", { name: "별빛 Camp", sido: "강원특별자치도", sigungu: "홍천군" }),
    camp("2", { name: "경남캠핑장", sido: "경상남도", sigungu: null }),
    camp("3", { name: "바다캠핑장", sido: "경상남도", sigungu: "남해군" }),
  ];

  test.each([
    ["이름 일부", "별빛", ["1"]],
    ["대소문자 무시", "camp", ["1"]],
    ["시군구", "남해", ["3"]],
    ["여러 단어", "강원 홍천", ["1"]],
    ["옛 시도 이름", "강원도", ["1"]],
    ["줄임말은 이름과 시도 모두", "경남", ["2", "3"]],
    ["빈 검색어", "  ", []],
    ["없는 이름", "없음", []],
  ])("%s", (_name, text, expected) => {
    expect(ids(searchCamps(camps, text))).toEqual(expected);
  });
});

describe("loadCamps", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("사이트 주소의 camps.json을 받는다", async () => {
    const fetchMock = vi.fn(async () => Response.json([camp("1")]));
    vi.stubGlobal("fetch", fetchMock);
    expect(ids(await loadCamps("https://example.com"))).toEqual(["1"]);
    expect(fetchMock).toHaveBeenCalledWith("https://example.com/camps.json");
  });

  test("실패하면 에러를 던진다", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
    await expect(loadCamps("")).rejects.toThrow("404");
  });
});

describe("출발지", () => {
  const origins = [
    { code: "12210", name: "전남광주통합특별시 동구", lat: 35.1461, lng: 126.9231 },
    { code: "41610", name: "경기도 광주시", lat: 37.4293, lng: 127.2551 },
    { code: "48820", name: "경상남도 고성군", lat: 34.973, lng: 128.3223 },
    { code: "51820", name: "강원특별자치도 고성군", lat: 38.3806, lng: 128.4678 },
  ];
  const codes = (text: string) => searchOrigins(origins, text).map(({ code }) => code);

  test("시·군·구 이름이 맞는 곳이 먼저 나온다", () => {
    expect(codes("광주")).toEqual(["41610", "12210"]);
    expect(codes(" ")).toEqual([]);
  });

  test("줄임말 시도로 같은 이름을 가린다", () => {
    expect(codes("고성")).toEqual(["48820", "51820"]);
    expect(codes("경남 고성")).toEqual(["48820"]);
  });

  test("가장 가까운 곳을 찾는다", () => {
    expect(nearestOrigin(origins, { lat: 37.5, lng: 127 })?.code).toBe("41610");
    expect(nearestOrigin([], { lat: 37.5, lng: 127 })).toBeUndefined();
  });
});

describe("rankCamps", () => {
  const ids = (camps: CampSummary[], roads: Parameters<typeof rankCamps>[1]) =>
    rankCamps(camps, roads).map(({ camp }) => camp.id);
  const camps = ["a", "b", "c", "d"].map((id) => camp(id));

  test("출발지가 한 곳이면 시간이 짧은 순이고, 모르는 곳은 맨 뒤다", () => {
    expect(ids(camps, [{ a: null, b: [10, 30], c: [40, 20] }])).toEqual(["c", "b", "a", "d"]);
  });

  test("여러 곳이면 제일 오래 걸리는 시간, 같으면 합으로 정한다", () => {
    const first = { a: [1, 10], b: [1, 60], c: [1, 60], d: [1, 5] } as const;
    const second = { a: [1, 90], b: [1, 50], c: [1, 40], d: null } as const;
    // d는 한 명에게 가장 가깝지만 다른 한 명의 거리를 모른다
    const roads = [first, second].map((byCamp) => structuredClone(byCamp)) as never;
    expect(ids(camps, roads)).toEqual(["c", "b", "a", "d"]);
  });

  test("휴장은 빼고, 출발지 순서대로 거리를 붙인다", () => {
    const open = camp("a");
    const ranked = rankCamps([open, camp("b", { suspended: true })], [{ a: [3, 5] }, {}]);
    expect(ranked).toEqual([{ camp: open, roads: [[3, 5], null] }]);
  });
});
