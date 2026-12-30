export const SITE_NAME = "모닥핀";
export const SITE_TITLE = "모닥핀 - 나란히 비교하는 캠핑장 지도";
export const SITE_DESCRIPTION =
  "전국 캠핑장의 위치와 시설을 지도에서 보고, 마음에 드는 곳을 나란히 비교해 보세요. 예약은 캠핑장 홈페이지나 네이버로 이어 드려요.";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** 절대 URL. 페이지는 /로 끝내 리다이렉트를 피하고, 파일(sitemap.xml 등)은 그대로 둔다. */
export function absoluteUrl(path: string) {
  const isPage = !path.endsWith("/") && !/\.\w+$/.test(path);
  return new URL(isPage ? `${path}/` : path, SITE_URL).href;
}
