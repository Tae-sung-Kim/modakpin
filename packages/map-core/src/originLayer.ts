import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import VectorLayer from "ol/layer/Vector";
import { fromLonLat } from "ol/proj";
import VectorSource from "ol/source/Vector";
import Fill from "ol/style/Fill";
import Icon from "ol/style/Icon";
import Stroke from "ol/style/Stroke";
import Style from "ol/style/Style";
import Text from "ol/style/Text";

/** icon은 이미지 주소. 범례와 같은 그림을 쓰도록 화면에서 넘긴다. */
export type OriginPin = { lat: number; lng: number; label: string; icon: string };

/** 출발지 핀 레이어. 그림 아래에 이름을 쓴다. */
export function createOriginLayer() {
  const source = new VectorSource<Feature<Point>>();
  return {
    layer: new VectorLayer({ source }),
    source,
    /** 출발지를 통째로 바꾼다. */
    setOrigins(origins: OriginPin[]) {
      source.clear(true);
      source.addFeatures(
        origins.map(({ lat, lng, label, icon }) => {
          const feature = new Feature(new Point(fromLonLat([lng, lat])));
          feature.setStyle(
            new Style({
              image: new Icon({ src: icon }),
              text: new Text({
                text: label,
                offsetY: 26,
                font: "bold 13px sans-serif",
                fill: new Fill({ color: "#1e2a4a" }),
                stroke: new Stroke({ color: "#fff", width: 4 }),
              }),
            }),
          );
          return feature;
        }),
      );
    },
  };
}
