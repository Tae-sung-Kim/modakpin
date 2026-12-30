import type Circle from "ol/geom/Circle";
import Draw from "ol/interaction/Draw";
import VectorLayer from "ol/layer/Vector";
import type OlMap from "ol/Map";
import { toLonLat } from "ol/proj";
import VectorSource from "ol/source/Vector";
import { getDistance } from "ol/sphere";

export type CircleArea = { lat: number; lng: number; radiusKm: number };

/** 지도의 원을 실제 거리로 바꾼다. 지도 좌표의 반지름은 위도 때문에 실제보다 크다. */
export function toCircleArea(circle: Circle): CircleArea {
  const [x = 0, y = 0] = circle.getCenter();
  const center = toLonLat([x, y]);
  const edge = toLonLat([x + circle.getRadius(), y]);
  const [lng = 0, lat = 0] = center;
  return { lat, lng, radiusKm: getDistance(center, edge) / 1000 };
}

/** 원 그리기. 가운데를 누른 채 끌었다 놓으면 끝난다(손가락도 같음). */
export function createCircleDraw(map: OlMap) {
  const source = new VectorSource();
  map.addLayer(new VectorLayer({ source }));
  let draw: Draw | null = null;

  function stop() {
    if (draw) map.removeInteraction(draw);
    draw = null;
  }

  function clearDraw() {
    stop();
    source.clear();
  }

  function startCircleDraw(callback: (area: CircleArea) => void) {
    clearDraw();
    draw = new Draw({ source, type: "Circle", freehand: true, stopClick: true });
    draw.on("drawend", ({ feature }) => {
      const circle = feature.getGeometry() as Circle;
      // 끌지 않고 누르기만 했으면 계속 그리게 둔다
      if (circle.getRadius() === 0) return;
      stop();
      callback(toCircleArea(circle));
    });
    map.addInteraction(draw);
  }

  return { startCircleDraw, clearDraw };
}
