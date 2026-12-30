import { z } from "zod";

// null = 원본에 정보 없음. false와 다르다.
export const CampSummary = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  // 원본에 좌표가 없으면 lat, lng 둘 다 null. 지도에는 못 찍고 주소만 보여 준다
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  sido: z.string().nullable(),
  sigungu: z.string().nullable(),
  types: z.array(z.string()),
  facilities: z.array(z.string()),
  hasPower: z.boolean().nullable(),
  petAllowed: z.boolean().nullable(),
  petSmallOnly: z.boolean(),
  winterOpen: z.boolean().nullable(),
  suspended: z.boolean(),
  thumbnail: z.string().nullable(),
});
export type CampSummary = z.infer<typeof CampSummary>;

export const CampDetail = CampSummary.extend({
  addr: z.string().nullable(),
  tel: z.string().nullable(),
  homepage: z.string().nullable(),
  intro: z.string().nullable(),
});
export type CampDetail = z.infer<typeof CampDetail>;

export const CampFilter = z.object({
  power: z.boolean().optional(),
  pet: z.boolean().optional(),
  winter: z.boolean().optional(),
  types: z.array(z.string()).optional(),
});
export type CampFilter = z.infer<typeof CampFilter>;

export const Snapshot = z.object({
  generatedAt: z.iso.datetime(),
  camps: z.array(CampDetail),
});
export type Snapshot = z.infer<typeof Snapshot>;

/** 출발지로 고를 수 있는 시·군·자치구. 좌표는 청사 위치다. */
export const Origin = z.object({
  // 법정동코드 앞 5자리
  code: z.string().regex(/^\d{5}$/),
  // "경기도 광주시"처럼 시도까지 쓴다
  name: z.string().min(1),
  lat: z.number().min(33).max(39),
  lng: z.number().min(124).max(132),
});
export type Origin = z.infer<typeof Origin>;

/** 출발지 하나에서 캠핑장까지. 캠핑장 id → [km, 분]. 차로만 갈 수 없거나 알 수 없으면 null. */
export const Roads = z.record(
  z.string(),
  z.tuple([z.number().int().min(0), z.number().int().min(0)]).nullable(),
);
export type Roads = z.infer<typeof Roads>;
