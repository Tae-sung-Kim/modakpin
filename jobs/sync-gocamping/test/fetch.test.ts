import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { fetchAllCamps } from "../src/fetch.ts";

vi.mock("node:timers/promises", () => ({ setTimeout: () => Promise.resolve() }));

const fetchMock = vi.fn<(url: URL) => Promise<Response>>();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const page = (ids: string[], totalCount: number) =>
  Response.json({
    response: {
      header: { resultCode: "0000" },
      body: {
        items: ids.length ? { item: ids.map((contentId) => ({ contentId })) } : "",
        totalCount,
      },
    },
  });

test("모든 페이지를 받고 겹친 캠핑장은 하나로 합친다", async () => {
  fetchMock
    .mockResolvedValueOnce(page(["1", "2"], 2001))
    .mockResolvedValueOnce(page(["2", "3"], 2001))
    .mockResolvedValueOnce(page([], 2001));
  const result = await fetchAllCamps("key");
  expect(result.items.map((item) => item.contentId)).toEqual(["1", "2", "3"]);
  expect(result.totalCount).toBe(2001);
  expect(fetchMock.mock.calls.map(([url]) => url.searchParams.get("pageNo"))).toEqual([
    "1",
    "2",
    "3",
  ]);
});

test("실패하면 다시 시도한다", async () => {
  fetchMock
    .mockRejectedValueOnce(new Error("network"))
    .mockResolvedValueOnce(new Response("<OpenAPI_ServiceResponse/>"))
    .mockResolvedValueOnce(Response.json({ response: { header: { resultCode: "22" } } }))
    .mockResolvedValueOnce(page(["1"], 1));
  expect((await fetchAllCamps("key")).items).toHaveLength(1);
});

test("3회 재시도해도 실패하면 에러를 던진다", async () => {
  fetchMock.mockImplementation(async () => new Response("down", { status: 500 }));
  await expect(fetchAllCamps("key")).rejects.toThrow("HTTP 500");
  expect(fetchMock).toHaveBeenCalledTimes(4);
});
