import TileLayer from "ol/layer/Tile";
import OSM from "ol/source/OSM";
import XYZ from "ol/source/XYZ";

/** 배경지도 소스. VWorld 키가 없으면 OSM을 쓴다. */
export function createBasemapSource(vworldKey?: string) {
  if (!vworldKey) return new OSM();
  return new XYZ({
    // VWorld는 행(y)이 열(x)보다 먼저 온다
    url: `https://api.vworld.kr/req/wmts/1.0.0/${vworldKey}/Base/{z}/{y}/{x}.png`,
    minZoom: 6,
    maxZoom: 19,
    attributions: '© <a href="https://www.vworld.kr" target="_blank" rel="noopener">VWorld</a>',
  });
}

const MAX_FAILURES = 6;

/** 배경지도 레이어. 키가 만료되거나 VWorld가 멈춰 그림을 연달아 못 받으면 OSM으로 바꾼다. */
export function createBasemapLayer(vworldKey?: string) {
  const source = createBasemapSource(vworldKey);
  const layer = new TileLayer({ source });
  if (source instanceof OSM) return layer;
  let failures = 0;
  source.on("tileloadend", () => {
    failures = 0;
  });
  source.on("tileloaderror", () => {
    failures++;
    if (failures === MAX_FAILURES) layer.setSource(new OSM());
  });
  return layer;
}
