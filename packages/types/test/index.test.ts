import { expect, test } from "vitest";
import { CampDetail, CampFilter, CampSummary, Origin, Snapshot } from "../src/index";

const summary: CampSummary = {
  id: "444",
  name: "판앤팜 치유정원",
  lat: 36.1840801,
  lng: 126.7225639,
  sido: "충청남도",
  sigungu: "부여군",
  types: ["일반야영장"],
  facilities: ["전기", "온수"],
  hasPower: true,
  petAllowed: false,
  petSmallOnly: false,
  winterOpen: null,
  suspended: false,
  thumbnail: null,
};
const detail: CampDetail = {
  ...summary,
  addr: "충청남도 부여군 옥산면 신안로40번길 90",
  tel: null,
  homepage: null,
  intro: null,
};

test("CampSummary로 파싱하면 상세 필드가 빠진다", () => {
  expect(CampSummary.parse(detail)).toEqual(summary);
});

test("Snapshot은 올바른 캠핑장 목록을 받는다", () => {
  const snapshot = { generatedAt: new Date().toISOString(), camps: [detail] };
  expect(Snapshot.parse(snapshot)).toEqual(snapshot);
});

test.each([
  ["숫자 id", { id: 444 }],
  ["문자열 좌표", { lat: "36.18" }],
  ["범위를 벗어난 좌표", { lat: 126.7 }],
  ["휴장 여부 누락", { suspended: undefined }],
])("잘못된 값을 거부한다: %s", (_name, patch) => {
  expect(CampDetail.safeParse({ ...detail, ...patch }).success).toBe(false);
});

test("좌표가 없는 캠핑장을 받는다", () => {
  expect(CampDetail.safeParse({ ...detail, lat: null, lng: null }).success).toBe(true);
});

test("CampFilter는 빈 조건을 허용한다", () => {
  expect(CampFilter.parse({})).toEqual({});
});

test.each([
  ["짧은 코드", { code: "4161" }],
  ["국내가 아닌 좌표", { lat: 40 }],
])("Origin은 %s를 거부한다", (_, patch) => {
  const origin = { code: "41610", name: "경기도 광주시", lat: 37.4293, lng: 127.2551 };
  expect(Origin.safeParse(origin).success).toBe(true);
  expect(Origin.safeParse({ ...origin, ...patch }).success).toBe(false);
});
