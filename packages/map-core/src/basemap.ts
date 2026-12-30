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
