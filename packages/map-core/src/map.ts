import TileLayer from "ol/layer/Tile";
import OlMap from "ol/Map";
import { fromLonLat, transformExtent } from "ol/proj";
import View from "ol/View";
import { createBasemapSource } from "./basemap";

type Options = {
  center?: { lat: number; lng: number };
  zoom?: number;
  vworldKey?: string;
};

/** target에 지도를 그린다. 기본 화면은 대한민국 전체다. */
export function createMap(
  target: HTMLElement,
  { center = { lat: 36.2, lng: 127.8 }, zoom = 7, vworldKey }: Options = {},
) {
  return new OlMap({
    target,
    layers: [new TileLayer({ source: createBasemapSource(vworldKey) })],
    view: new View({
      center: fromLonLat([center.lng, center.lat]),
      zoom,
      // VWorld는 국내만, 6~19 레벨만 제공한다
      minZoom: 6,
      maxZoom: 19,
      extent: transformExtent([124, 32.5, 132, 39], "EPSG:4326", "EPSG:3857"),
      constrainOnlyCenter: true,
    }),
  });
}
