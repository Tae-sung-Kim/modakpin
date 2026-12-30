import { boundingExtent, getHeight, getWidth } from "ol/extent";
import type Feature from "ol/Feature";
import type Point from "ol/geom/Point";
import type BaseLayer from "ol/layer/Base";
import type OlMap from "ol/Map";
import { unByKey } from "ol/Observable";
import { fitExtent } from "./camera";
import { CLUSTER_DISTANCE } from "./campLayer";

/**
 * 핀이나 이름을 누르면 캠핑장 id를 알려 준다. 묶음을 누르면 확대한다.
 * 같은 자리에 있어 끝까지 확대해도 풀리지 않는 묶음은 id를 모두 넘긴다.
 */
export function onSelectCamp(map: OlMap, layers: BaseLayer[], callback: (ids: string[]) => void) {
  const key = map.on("click", ({ pixel }) => {
    const cluster = map.forEachFeatureAtPixel(pixel, (feature) => feature, {
      layerFilter: (candidate) => layers.includes(candidate),
      hitTolerance: 6,
    });
    if (!cluster) return;

    const members: Feature<Point>[] = cluster.get("features");
    const extent = boundingExtent(members.map((m) => m.getGeometry()?.getCoordinates() ?? []));
    // 묶음은 가운데 핀에서 양쪽으로 CLUSTER_DISTANCE까지 뻗는다
    const unsplittable = 2 * CLUSTER_DISTANCE * map.getView().getMinResolution();
    if (Math.max(getWidth(extent), getHeight(extent)) <= unsplittable) {
      callback(members.map((m) => String(m.getId())));
    } else {
      fitExtent(map, extent);
    }
  });
  return () => unByKey(key);
}
