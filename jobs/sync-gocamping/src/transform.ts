import type { camps } from "@modakpin/db";

/** basedList의 item. 모든 값이 문자열이고, 값이 없으면 빈 문자열이다. */
export type RawCamp = Record<
  | "contentId"
  | "facltNm"
  | "mapX"
  | "mapY"
  | "doNm"
  | "sigunguNm"
  | "addr1"
  | "addr2"
  | "induty"
  | "sbrsCl"
  | "animalCmgCl"
  | "operPdCl"
  | "manageSttus"
  | "firstImageUrl"
  | "tel"
  | "homepage"
  | "intro"
  | "modifiedtime",
  string
>;

export type CampRow = typeof camps.$inferInsert;

// 원본 induty에는 침대, TV 같은 비품 이름도 섞여 있다
const CAMP_TYPES = new Set(["일반야영장", "자동차야영장", "글램핑", "카라반", "캠프닉"]);

// 원본에 옛 이름과 새 이름이 섞여 있다
const RENAMED_SIDO: Record<string, string> = {
  강원도: "강원특별자치도",
  전라북도: "전북특별자치도",
};

const text = (value: string) => value.trim() || null;
const list = (value: string) =>
  value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

/** 목록에 항목이 있는지. 목록이 비었으면 정보가 없는 것이라 null. */
const includes = (values: string[], item: string) => (values.length ? values.includes(item) : null);

function parsePet(value: string) {
  if (value.startsWith("가능")) return true;
  return value === "불가능" ? false : null;
}

/** 링크로 쓸 수 있는 http(s) 주소만 남긴다. */
function parseHomepage(value: string) {
  // 일부 주소는 https:\/\/ 처럼 역슬래시가 섞여 온다
  const trimmed = value.trim().replaceAll("\\/", "/");
  const url = URL.parse(/^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`);
  return url?.hostname.includes(".") ? url.href : null;
}

/** 국내 좌표가 아니면 지도에 찍을 수 없어 둘 다 null. */
function parseCoords(raw: RawCamp) {
  const lat = Number(raw.mapY);
  const lng = Number(raw.mapX);
  const inKorea = lat > 32 && lat < 39 && lng > 124 && lng < 132;
  return inKorea ? { lat, lng } : { lat: null, lng: null };
}

/** 원본은 날짜만 준다. 한국 시간 자정으로 본다. 날짜가 이상하면 null. */
function parseDate(value: string) {
  const date = new Date(`${value.trim()}T00:00:00+09:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 원본 한 건을 camps 행으로 바꾼다. */
export function transform(raw: RawCamp): CampRow {
  const facilities = list(raw.sbrsCl);
  const sido = text(raw.doNm);
  return {
    id: raw.contentId,
    name: raw.facltNm.trim(),
    sido: sido && (RENAMED_SIDO[sido] ?? sido),
    sigungu: text(raw.sigunguNm),
    // addr1이 비고 addr2에만 주소가 있는 곳이 있다
    addr: text(raw.addr1) ?? text(raw.addr2),
    ...parseCoords(raw),
    types: list(raw.induty).filter((type) => CAMP_TYPES.has(type)),
    facilities,
    hasPower: includes(facilities, "전기"),
    petAllowed: parsePet(raw.animalCmgCl),
    petSmallOnly: raw.animalCmgCl === "가능(소형견)",
    winterOpen: includes(list(raw.operPdCl), "겨울"),
    suspended: raw.manageSttus === "휴장",
    thumbnail: text(raw.firstImageUrl),
    tel: text(raw.tel),
    homepage: parseHomepage(raw.homepage),
    intro: text(raw.intro),
    raw,
    sourceModifiedAt: parseDate(raw.modifiedtime),
  };
}
