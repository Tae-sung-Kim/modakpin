// @vitest-environment happy-dom
import BaseEvent from "ol/events/Event";
import Feature from "ol/Feature";
import Circle from "ol/geom/Circle";
import Point from "ol/geom/Point";
import Draw, { DrawEvent } from "ol/interaction/Draw";
import VectorLayer from "ol/layer/Vector";
import OlMap from "ol/Map";
import { fromLonLat, toLonLat } from "ol/proj";
import View from "ol/View";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fitToCamps, flyTo } from "../src/camera";
import { createCircleDraw, toCircleArea } from "../src/circleDraw";
import { createMap } from "../src/map";
import { onSelectCamp } from "../src/select";

let map: OlMap;
beforeEach(() => {
  map = new OlMap({ view: new View({ center: fromLonLat([127.8, 36.2]), zoom: 7, maxZoom: 19 }) });
});

const pin = (id: string, lng: number, lat: number) => {
  const feature = new Feature(new Point(fromLonLat([lng, lat])));
  feature.setId(id);
  return feature;
};

describe("onSelectCamp", () => {
  const layer = new VectorLayer();
  function click(...members: Feature[]) {
    vi.spyOn(map, "forEachFeatureAtPixel").mockReturnValue(
      members.length ? new Feature({ features: members }) : undefined,
    );
    map.dispatchEvent(Object.assign(new BaseEvent("click"), { pixel: [0, 0] }) as never);
  }

  test("핀을 누르면 id를 넘긴다", () => {
    const callback = vi.fn();
    onSelectCamp(map, [layer], callback);
    click(pin("444", 127, 37));
    expect(callback).toHaveBeenCalledWith(["444"]);
  });

  test("빈 곳을 누르면 아무 일도 없다", () => {
    const callback = vi.fn();
    onSelectCamp(map, [layer], callback);
    click();
    expect(callback).not.toHaveBeenCalled();
  });

  test("묶음을 누르면 고르지 않고 확대한다", () => {
    const callback = vi.fn();
    const fit = vi.spyOn(map.getView(), "fit").mockReturnValue();
    onSelectCamp(map, [layer], callback);
    click(pin("1", 127, 37), pin("2", 127.1, 37));
    expect(fit).toHaveBeenCalledOnce();
    expect(callback).not.toHaveBeenCalled();
  });

  test("같은 자리의 캠핑장은 모두 넘긴다", () => {
    const callback = vi.fn();
    onSelectCamp(map, [layer], callback);
    click(pin("1", 127, 37), pin("2", 127, 37));
    expect(callback).toHaveBeenCalledWith(["1", "2"]);
  });

  test("돌려받은 함수를 부르면 더 듣지 않는다", () => {
    const callback = vi.fn();
    onSelectCamp(map, [layer], callback)();
    click(pin("1", 127, 37));
    expect(callback).not.toHaveBeenCalled();
  });
});

describe("카메라", () => {
  test("flyTo는 그 위치로 움직인다", () => {
    const animate = vi.spyOn(map.getView(), "animate").mockReturnValue();
    flyTo(map, { lat: 37, lng: 127 });
    expect(animate.mock.calls[0]?.[0]).toMatchObject({ center: fromLonLat([127, 37]), zoom: 14 });
  });

  test("아래가 가려지면 그 절반만큼 위에 보이게 한다", () => {
    const animate = vi.spyOn(map.getView(), "animate").mockReturnValue();
    flyTo(map, { lat: 37, lng: 127, zoom: 10, bottomInset: 200 });
    const [x = 0, y = 0] = fromLonLat([127, 37]);
    const shift = 100 * map.getView().getResolutionForZoom(10);
    expect(animate.mock.calls[0]?.[0]).toMatchObject({ center: [x, y - shift] });
  });

  test("fitToCamps는 좌표가 있는 캠핑장만 쓰고, 없으면 움직이지 않는다", () => {
    const fit = vi.spyOn(map.getView(), "fit").mockReturnValue();
    fitToCamps(map, [{ lat: null, lng: null }]);
    expect(fit).not.toHaveBeenCalled();
    fitToCamps(map, [
      { lat: 37, lng: 127 },
      { lat: null, lng: null },
      { lat: 35, lng: 129 },
    ]);
    const [minX = 0, minY = 0] = (fit.mock.calls[0]?.[0] ?? []) as number[];
    expect(toLonLat([minX, minY])[0]).toBeCloseTo(127);
    expect(toLonLat([minX, minY])[1]).toBeCloseTo(35);
  });
});

describe("원 그리기", () => {
  const draws = () =>
    map
      .getInteractions()
      .getArray()
      .filter((i) => i instanceof Draw);
  // 북위 37도에서 지도 좌표 10km는 실제 약 8km
  const circle = new Circle(fromLonLat([127, 37]), 10_000);

  test("지도 반지름을 실제 거리로 바꾼다", () => {
    const area = toCircleArea(circle);
    expect(area.lat).toBeCloseTo(37);
    expect(area.lng).toBeCloseTo(127);
    expect(area.radiusKm).toBeCloseTo(10 * Math.cos((37 * Math.PI) / 180), 1);
  });

  test("다 그리면 결과를 넘기고 그리기를 끝낸다", () => {
    const callback = vi.fn();
    createCircleDraw(map).startCircleDraw(callback);
    expect(draws()).toHaveLength(1);
    draws()[0]?.dispatchEvent(new DrawEvent("drawend" as never, new Feature(circle)));
    expect(callback).toHaveBeenCalledWith(toCircleArea(circle));
    expect(draws()).toHaveLength(0);
  });

  test("끌지 않고 누르기만 하면 끝내지 않는다", () => {
    const callback = vi.fn();
    createCircleDraw(map).startCircleDraw(callback);
    const dot = new Feature(new Circle(fromLonLat([127, 37]), 0));
    draws()[0]?.dispatchEvent(new DrawEvent("drawend" as never, dot));
    expect(callback).not.toHaveBeenCalled();
    expect(draws()).toHaveLength(1);
  });

  test("clearDraw는 그리던 것을 취소하고, 다시 시작해도 하나만 돈다", () => {
    const { startCircleDraw, clearDraw } = createCircleDraw(map);
    startCircleDraw(vi.fn());
    startCircleDraw(vi.fn());
    expect(draws()).toHaveLength(1);
    clearDraw();
    expect(draws()).toHaveLength(0);
  });
});

test("createMap을 만들고 없앨 수 있다", () => {
  const campMap = createMap(document.createElement("div"));
  campMap.setCamps([]);
  expect(() => campMap.destroy()).not.toThrow();
});
