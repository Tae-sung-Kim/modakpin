export const SITE_NAME = "모닥핀";
export const SITE_TITLE = "모닥핀 - 조건에 딱 맞는 캠핑장 지도";
export const SITE_DESCRIPTION =
  "전국 캠핑장을 지도에서 한눈에. 전기 사용, 반려견 동반, 겨울 운영 같은 조건으로 나에게 맞는 캠핑장을 빠르게 찾아보세요.";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** 절대 URL. 페이지는 /로 끝내 리다이렉트를 피하고, 파일(sitemap.xml 등)은 그대로 둔다. */
export function absoluteUrl(path: string) {
  const isPage = !path.endsWith("/") && !/\.\w+$/.test(path);
  return new URL(isPage ? `${path}/` : path, SITE_URL).href;
}
