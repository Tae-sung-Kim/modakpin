import type { CampDetail } from "@modakpin/types";
import { campRegion } from "./campText.ts";
import { absoluteUrl } from "./site.ts";

export const campUrl = ({ id }: CampDetail) => absoluteUrl(`/camp/${id}`);

/** 검색 결과에 보일 설명. 소개글이 없으면 아는 정보로 만든다. */
export function campDescription(camp: CampDetail) {
  const intro = camp.intro?.replace(/\s+/g, " ").trim();
  if (intro) return intro.length > 120 ? `${intro.slice(0, 119)}…` : intro;
  const kind = camp.types.join(", ") || "캠핑장";
  return `${[campRegion(camp), camp.name].filter(Boolean).join(" ")} (${kind})의 위치, 시설, 연락처를 확인하세요.`;
}

/** schema.org Campground. script 안에 넣으므로 <를 이스케이프한다. */
export function campJsonLd(camp: CampDetail) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Campground",
    name: camp.name,
    url: campUrl(camp),
    description: campDescription(camp),
    image: camp.thumbnail ?? undefined,
    telephone: camp.tel ?? undefined,
    petsAllowed: camp.petAllowed ?? undefined,
    address: {
      "@type": "PostalAddress",
      addressCountry: "KR",
      addressRegion: camp.sido ?? undefined,
      addressLocality: camp.sigungu ?? undefined,
      streetAddress: camp.addr ?? undefined,
    },
    geo:
      camp.lat === null || camp.lng === null
        ? undefined
        : { "@type": "GeoCoordinates", latitude: camp.lat, longitude: camp.lng },
    amenityFeature: camp.facilities.map((name) => ({
      "@type": "LocationFeatureSpecification",
      name,
      value: true,
    })),
  };
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}
