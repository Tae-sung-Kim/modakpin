import { boolean, doublePrecision, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const camps = pgTable("camps", {
  id: text("id").primaryKey(), // contentId. 공개 URL에 쓰므로 순번을 쓰지 않는다
  name: text("name").notNull(),
  sido: text("sido"),
  sigungu: text("sigungu"),
  addr: text("addr"),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  types: text("types").array().notNull(), // induty 분해
  facilities: text("facilities").array().notNull(), // sbrsCl 분해
  hasPower: boolean("has_power"), // facilities에 "전기" 포함 여부
  petAllowed: boolean("pet_allowed"), // animalCmgCl 해석
  petSmallOnly: boolean("pet_small_only").default(false).notNull(), // animalCmgCl이 "가능(소형견)"
  winterOpen: boolean("winter_open"), // operPdCl에 "겨울" 포함 여부
  suspended: boolean("suspended").notNull(), // manageSttus가 "휴장"
  thumbnail: text("thumbnail"),
  tel: text("tel"),
  homepage: text("homepage"),
  intro: text("intro"),
  raw: jsonb("raw").notNull(), // 원본 보관
  sourceModifiedAt: timestamp("source_modified_at", { withTimezone: true }),
  syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
});
