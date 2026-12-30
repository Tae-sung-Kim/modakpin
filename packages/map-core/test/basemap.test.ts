import OSM from "ol/source/OSM";
import { expect, test } from "vitest";
import { createBasemapSource } from "../src/basemap";

const tileUrl = (source: ReturnType<typeof createBasemapSource>) =>
  source.getTileUrlFunction()([11, 1746, 793], 1, source.getProjection() as never);

test("키가 있으면 VWorld를 쓰고 행, 열 순서로 요청한다", () => {
  const source = createBasemapSource("test-key");
  expect(source).not.toBeInstanceOf(OSM);
  expect(tileUrl(source)).toBe(
    "https://api.vworld.kr/req/wmts/1.0.0/test-key/Base/11/793/1746.png",
  );
});

test.each([undefined, ""])("키가 없으면(%j) OSM을 쓴다", (key) => {
  const source = createBasemapSource(key);
  expect(source).toBeInstanceOf(OSM);
  expect(tileUrl(source)).toContain("openstreetmap.org/11/1746/793.png");
});
