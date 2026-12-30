import { expect, test } from "vitest";
import { type RawCamp, transform } from "../src/transform.ts";
import sample from "./fixtures/basedList.sample.json";

const items: RawCamp[] = sample.response.body.items.item;
const base = items.find((item) => item.contentId === "444") as RawCamp;
const convert = (patch: Partial<Record<string, string>>) =>
  transform({ ...base, ...patch } as RawCamp);

test("샘플의 모든 캠핑장을 변환한다", () => {
  expect(items.map(transform)).toHaveLength(items.length);
});

test("원본 한 건을 camps 행으로 바꾼다", () => {
  expect(transform(base)).toMatchObject({
    id: "444",
    name: "판앤팜 치유정원",
    sido: "충청남도",
    sigungu: "부여군",
    addr: "충청남도 부여군 옥산면 신안로40번길 90",
    lat: 36.1840801,
    lng: 126.7225639,
    types: ["일반야영장"],
    hasPower: true,
    petAllowed: false,
    winterOpen: null,
    suspended: false,
    tel: "041-833-7001",
    sourceModifiedAt: new Date("2026-12-28T15:00:00Z"),
    raw: base,
  });
});

test.each([
  ["빈 좌표", { mapX: "", mapY: "" }],
  ["(0,0)", { mapX: "0", mapY: "0" }],
  ["숫자가 아닌 좌표", { mapX: "abc" }],
  ["경도와 위도가 뒤바뀜", { mapX: "36.18", mapY: "126.72" }],
])("지도에 찍을 수 없으면 좌표만 비운다: %s", (_name, patch) => {
  expect(convert(patch)).toMatchObject({ id: "444", lat: null, lng: null });
});

test("addr1이 비면 addr2를 주소로 쓴다", () => {
  expect(convert({ addr1: "", addr2: "대전 유성구 세동 432-1" }).addr).toBe(
    "대전 유성구 세동 432-1",
  );
});

test.each([
  ["전기,온수", true],
  ["온수", false],
  ["", null],
])("hasPower: %j → %j", (sbrsCl, expected) => {
  expect(convert({ sbrsCl }).hasPower).toBe(expected);
});

test.each([
  ["가능", true],
  ["가능(소형견)", true],
  ["불가능", false],
  ["", null],
])("petAllowed: %j → %j", (animalCmgCl, expected) => {
  expect(convert({ animalCmgCl }).petAllowed).toBe(expected);
});

test.each([
  ["봄,여름,가을,겨울", true],
  ["봄,여름,가을", false],
  ["", null],
])("winterOpen: %j → %j", (operPdCl, expected) => {
  expect(convert({ operPdCl }).winterOpen).toBe(expected);
});

test("소형견만 되는 곳을 구분한다", () => {
  expect(convert({ animalCmgCl: "가능(소형견)" }).petSmallOnly).toBe(true);
  expect(convert({ animalCmgCl: "가능" }).petSmallOnly).toBe(false);
});

test("휴장을 구분한다", () => {
  expect(convert({ manageSttus: "휴장" }).suspended).toBe(true);
});

test("types에는 캠핑장 유형만 남긴다", () => {
  expect(convert({ induty: "글램핑,침대,TV,에어컨" }).types).toEqual(["글램핑"]);
});

test.each([
  ["강원도", "강원특별자치도"],
  ["전라북도", "전북특별자치도"],
  ["경기도", "경기도"],
  ["", null],
])("sido: %j → %j", (doNm, expected) => {
  expect(convert({ doNm }).sido).toBe(expected);
});

test("앞뒤 공백을 없애고 빈 값은 null로 둔다", () => {
  expect(convert({ facltNm: "약사계곡 캠핑장 ", tel: "", sbrsCl: "" })).toMatchObject({
    name: "약사계곡 캠핑장",
    tel: null,
    facilities: [],
  });
});

test.each([
  ["www.lepovalley.com", "http://www.lepovalley.com/"],
  ["https://cafe.naver.com/jjcampsite\t", "https://cafe.naver.com/jjcampsite"],
  ["https:\\/\\/domeisland304.com\\/", "https://domeisland304.com/"],
  ["피노키오캠핑장", null],
  ["javascript:alert(1)", null],
  ["", null],
])("homepage: %j → %j", (homepage, expected) => {
  expect(convert({ homepage }).homepage).toBe(expected);
});

test.each(["", "0000-00-00", "없음"])(
  "수정일이 %j이면 null로 두고 나머지는 살린다",
  (modifiedtime) => {
    expect(convert({ modifiedtime, facltNm: "캠핑장" })).toMatchObject({
      name: "캠핑장",
      sourceModifiedAt: null,
    });
  },
);
