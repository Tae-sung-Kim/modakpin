import type { CampSummary } from "@modakpin/types";
import TileLayer from "ol/layer/Tile";
import OlMap from "ol/Map";
import { fromLonLat, transformExtent } from "ol/proj";
import View from "ol/View";
import { createBasemapSource } from "./basemap";
import { fitToCamps, flyTo } from "./camera";
import { createCampLayer } from "./campLayer";
import { createCircleDraw } from "./circleDraw";
import { createOriginLayer } from "./originLayer";
import { onSelectCamp } from "./select";

type Options = {
  center?: { lat: number; lng: number };
  zoom?: number;
  vworldKey?: string;
};

/** target에 지도를 그린다. 기본 화면은 대한민국 전체다. 다 쓰면 destroy를 부른다. */
export function createMap(
  target: HTMLElement,
  { center = { lat: 36.2, lng: 127.8 }, zoom = 7, vworldKey }: Options = {},
) {
  const map = new OlMap({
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

  // 핀이 원 위에 오도록 나중에 올린다
  const circleDraw = createCircleDraw(map);
  const { layer, nameLayer, setCamps, setPicked } = createCampLayer();
  map.addLayer(nameLayer);
  map.addLayer(layer);
  const { layer: originLayer, setOrigins } = createOriginLayer();
  map.addLayer(originLayer);

  return {
    setCamps,
    setPicked,
    setOrigins,
    ...circleDraw,
    onSelectCamp: (callback: (ids: string[]) => void) =>
      onSelectCamp(map, [layer, nameLayer], callback),
    flyTo: (to: Parameters<typeof flyTo>[1]) => flyTo(map, to),
    fitToCamps: (camps: Pick<CampSummary, "lat" | "lng">[]) => fitToCamps(map, camps),
    destroy: () => map.dispose(),
  };
}
export type CampMap = ReturnType<typeof createMap>;
