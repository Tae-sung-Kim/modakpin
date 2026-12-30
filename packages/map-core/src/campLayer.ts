import type { CampSummary } from "@modakpin/types";
import Feature, { type FeatureLike } from "ol/Feature";
import Point from "ol/geom/Point";
import VectorLayer from "ol/layer/Vector";
import { fromLonLat } from "ol/proj";
import Cluster from "ol/source/Cluster";
import VectorSource from "ol/source/Vector";
import CircleStyle from "ol/style/Circle";
import Fill from "ol/style/Fill";
import Stroke from "ol/style/Stroke";
import Style from "ol/style/Style";
import Text from "ol/style/Text";

const NAVY = "#1e2a4a";
const ORANGE = "#c9400c";
const white = new Stroke({ color: "#fff", width: 2 });

const marker = (color: string) =>
  new Style({ image: new CircleStyle({ radius: 8, fill: new Fill({ color }), stroke: white }) });
const powerMarker = marker(ORANGE);
const defaultMarker = marker(NAVY);

/** 고른 핀. 비교표와 같은 번호를 단다. */
const pickedMarker = (order: number, color: string) =>
  new Style({
    image: new CircleStyle({ radius: 14, fill: new Fill({ color }), stroke: white }),
    text: new Text({
      text: String(order),
      font: "bold 15px sans-serif",
      fill: new Fill({ color: "#fff" }),
    }),
    zIndex: 1,
  });

function clusterMarker(count: number) {
  return new Style({
    image: new CircleStyle({
      radius: count < 10 ? 14 : count < 100 ? 18 : 24,
      fill: new Fill({ color: NAVY }),
      stroke: white,
    }),
    text: new Text({
      text: String(count),
      font: "bold 13px sans-serif",
      fill: new Fill({ color: "#fff" }),
    }),
  });
}

export const CLUSTER_DISTANCE = 40;

// 지도를 움직일 때마다 불리므로 같은 숫자는 다시 만들지 않는다
const clusterMarkers = new Map<number, Style>();

/** 묶음은 숫자 원, 하나면 핀. 전기가 확인된 캠핑장은 주황, 나머지는 남색. 고른 핀은 크고 번호가 있다. */
export function campStyle(cluster: FeatureLike, picked: string[] = []) {
  const members: Feature[] = cluster.get("features");
  if (members.length === 1) {
    const hasPower = members[0]?.get("hasPower");
    const order = picked.indexOf(String(members[0]?.getId())) + 1;
    if (order) return pickedMarker(order, hasPower ? ORANGE : NAVY);
    return hasPower ? powerMarker : defaultMarker;
  }

  let style = clusterMarkers.get(members.length);
  if (!style) {
    style = clusterMarker(members.length);
    clusterMarkers.set(members.length, style);
  }
  return style;
}

/** 캠핑장 핀 레이어. 가까운 핀은 하나로 묶는다. */
export function createCampLayer() {
  const source = new VectorSource<Feature<Point>>();
  let picked: string[] = [];
  const layer = new VectorLayer({
    source: new Cluster({ source, distance: CLUSTER_DISTANCE }),
    style: (cluster) => campStyle(cluster, picked),
  });

  return {
    layer,
    source,
    /** 고른 캠핑장의 핀에 순서대로 번호를 단다. */
    setPicked(ids: string[]) {
      picked = ids;
      layer.changed();
    },
    /** 지도에 보일 캠핑장을 통째로 바꾼다. 좌표가 없는 캠핑장은 건너뛴다. */
    setCamps(camps: CampSummary[]) {
      const features = camps.flatMap(({ id, lat, lng, hasPower }) => {
        if (lat === null || lng === null) return [];
        const feature = new Feature({ geometry: new Point(fromLonLat([lng, lat])), hasPower });
        feature.setId(id);
        return [feature];
      });
      source.clear(true);
      source.addFeatures(features);
    },
  };
}
