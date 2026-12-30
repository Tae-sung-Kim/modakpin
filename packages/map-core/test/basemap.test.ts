import OSM from "ol/source/OSM";
import { describe, expect, test } from "vitest";
import { createBasemapLayer, createBasemapSource } from "../src/basemap";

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

describe("그림을 못 받을 때", () => {
  const start = (key?: string) => {
    const layer = createBasemapLayer(key);
    const source = layer.getSource();
    const send = (type: string, times: number) => {
      for (let i = 0; i < times; i++) source?.dispatchEvent(type);
    };
    return { layer, send };
  };

  test("연달아 실패하면 OSM으로 바꾼다", () => {
    const { layer, send } = start("expired-key");
    send("tileloaderror", 5);
    expect(layer.getSource()).not.toBeInstanceOf(OSM);
    send("tileloaderror", 1);
    expect(layer.getSource()).toBeInstanceOf(OSM);
  });

  test("가끔 실패하는 것은 넘어간다", () => {
    const { layer, send } = start("test-key");
    send("tileloaderror", 5);
    send("tileloadend", 1);
    send("tileloaderror", 5);
    expect(layer.getSource()).not.toBeInstanceOf(OSM);
  });
});
