import type { CampDetail } from "@modakpin/types";
import { expect, test } from "vitest";
import sample from "../data/camps.sample.json";
import { campDescription, campJsonLd } from "../lib/campSeo.ts";

const camp = sample.camps[0] as CampDetail;

test("설명은 소개글을 120자 안으로 줄이고, 없으면 만들어 낸다", () => {
  expect(campDescription(camp).length).toBeLessThanOrEqual(120);
  expect(campDescription({ ...camp, intro: null })).toBe(
    "충청남도 부여군 판앤팜 치유정원 (일반야영장)의 위치, 시설, 연락처를 확인하세요.",
  );
});

test("JSON-LD에 위치와 주소가 들어간다", () => {
  expect(JSON.parse(campJsonLd(camp))).toMatchObject({
    "@type": "Campground",
    url: "http://localhost:3000/camp/444/",
    geo: { latitude: camp.lat, longitude: camp.lng },
    address: { streetAddress: camp.addr },
  });
});

test("좌표가 없으면 geo를 뺀다", () => {
  expect(JSON.parse(campJsonLd({ ...camp, lat: null, lng: null }))).not.toHaveProperty("geo");
});

test("데이터에 든 태그가 script를 끝내지 못한다", () => {
  const json = campJsonLd({ ...camp, intro: "</script><script>alert(1)</script>" });
  expect(json).not.toContain("<");
});
