import type { Extent } from "ol/extent";
import type OlMap from "ol/Map";
import { fromLonLat } from "ol/proj";
import { motionMs } from "./motion";

const DURATION_MS = 400;

export function fitExtent(map: OlMap, extent: Extent, maxZoom?: number) {
  map
    .getView()
    .fit(extent, { padding: [60, 40, 60, 40], maxZoom, duration: motionMs(DURATION_MS) });
}

type FlyTo = { lat: number; lng: number; zoom?: number; bottomInset?: number };

/** 그 위치로 움직인다. bottomInset은 정보 창이 지도 아래를 가리는 높이(px)로, 가리지 않은 곳의 가운데에 둔다. */
export function flyTo(map: OlMap, { lat, lng, zoom = 14, bottomInset = 0 }: FlyTo) {
  const view = map.getView();
  const [x = 0, y = 0] = fromLonLat([lng, lat]);
  const shift = (bottomInset / 2) * view.getResolutionForZoom(zoom);
  view.animate({ center: [x, y - shift], zoom, duration: motionMs(DURATION_MS) });
}
