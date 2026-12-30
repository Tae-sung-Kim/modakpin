import type { CampSummary } from "@modakpin/types";
import { boundingExtent, type Extent } from "ol/extent";
import type OlMap from "ol/Map";
import { fromLonLat } from "ol/proj";

const DURATION_MS = 400;

export function fitExtent(map: OlMap, extent: Extent, maxZoom?: number) {
  map.getView().fit(extent, { padding: [60, 40, 60, 40], maxZoom, duration: DURATION_MS });
}

export function flyTo(
  map: OlMap,
  { lat, lng, zoom = 14 }: { lat: number; lng: number; zoom?: number },
) {
  map.getView().animate({ center: fromLonLat([lng, lat]), zoom, duration: DURATION_MS });
}

/** 캠핑장이 모두 보이게 움직인다. 좌표가 있는 캠핑장이 없으면 그대로 둔다. */
export function fitToCamps(map: OlMap, camps: Pick<CampSummary, "lat" | "lng">[]) {
  const points = camps.flatMap(({ lat, lng }) =>
    lat === null || lng === null ? [] : [fromLonLat([lng, lat])],
  );
  if (points.length) fitExtent(map, boundingExtent(points), 14);
}
