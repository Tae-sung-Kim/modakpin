import { setTimeout as sleep } from "node:timers/promises";
import type { RawCamp } from "./transform.ts";

const ENDPOINT = "https://apis.data.go.kr/B551011/GoCamping/basedList";
const PAGE_SIZE = 1000;
const RETRY_DELAYS_MS = [1000, 2000, 4000];

type Page = { items: RawCamp[]; totalCount: number };

async function fetchPage(serviceKey: string, pageNo: number): Promise<Page> {
  const url = new URL(ENDPOINT);
  url.search = new URLSearchParams({
    serviceKey,
    MobileOS: "ETC",
    MobileApp: "modakpin",
    _type: "json",
    numOfRows: String(PAGE_SIZE),
    pageNo: String(pageNo),
  }).toString();

  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);

  // 한도 초과나 키 오류는 200이어도 JSON이 아니거나 성공 코드가 아닐 수 있다
  let response: {
    header?: { resultCode?: string };
    body?: { items: { item: RawCamp[] } | ""; totalCount: number };
  };
  try {
    response = JSON.parse(text).response;
  } catch {
    throw new Error(`JSON이 아닌 응답: ${text.slice(0, 200)}`);
  }
  if (response?.header?.resultCode !== "0000" || !response.body) {
    throw new Error(`API 오류: ${text.slice(0, 200)}`);
  }
  // 마지막 페이지를 넘으면 items가 빈 문자열이다
  const { items, totalCount } = response.body;
  return { items: items === "" ? [] : items.item, totalCount };
}

async function fetchPageWithRetry(serviceKey: string, pageNo: number): Promise<Page> {
  for (const delay of RETRY_DELAYS_MS) {
    try {
      return await fetchPage(serviceKey, pageNo);
    } catch (error) {
      console.warn(`${pageNo}페이지 실패, ${delay}ms 뒤 재시도: ${error}`);
      await sleep(delay);
    }
  }
  return fetchPage(serviceKey, pageNo);
}

/** 전 페이지를 받는다. 한 페이지라도 끝내 실패하면 에러를 던진다. */
export async function fetchAllCamps(serviceKey: string): Promise<Page> {
  // 받는 도중 순서가 밀리면 같은 캠핑장이 두 번 올 수 있어 id로 합친다
  const byId = new Map<string, RawCamp>();
  let totalCount = 0;
  let pageNo = 1;
  do {
    const page = await fetchPageWithRetry(serviceKey, pageNo);
    totalCount = page.totalCount;
    for (const item of page.items) byId.set(item.contentId, item);
  } while (pageNo++ * PAGE_SIZE < totalCount);
  return { items: [...byId.values()], totalCount };
}
