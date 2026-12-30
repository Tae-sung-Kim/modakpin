// @vitest-environment happy-dom
import type { CampSummary } from "@modakpin/types";
import Feature from "ol/Feature";
import type Style from "ol/style/Style";
import { expect, test } from "vitest";
import { campStyle, createCampLayer, nameStyle } from "../src/campLayer";

const camp = (id: string, patch: Partial<CampSummary> = {}): CampSummary => ({
  id,
  name: id,
  lat: 37.5665,
  lng: 126.978,
  sido: null,
  sigungu: null,
  types: [],
  hasPower: null,
  petAllowed: null,
  petSmallOnly: false,
  winterOpen: null,
  suspended: false,
  facilities: [],
  thumbnail: null,
  ...patch,
});

test("좌표가 있는 캠핑장만 올린다", () => {
  const { source, setCamps } = createCampLayer();
  setCamps([camp("1"), camp("2"), camp("3", { lat: null, lng: null })]);
  expect(source.getFeatures().map((f) => f.getId())).toEqual(["1", "2"]);
});

test("다시 부르면 이전 캠핑장을 지우고 바꾼다", () => {
  const { source, setCamps } = createCampLayer();
  setCamps([camp("1"), camp("2")]);
  setCamps([camp("2")]);
  expect(source.getFeatures().map((f) => f.getId())).toEqual(["2"]);
});

test("위도·경도를 지도 좌표(EPSG:3857)로 바꾼다", () => {
  const { source, setCamps } = createCampLayer();
  setCamps([camp("1")]);
  const [x, y] = source.getFeatureById("1")?.getGeometry()?.getCoordinates() ?? [];
  expect(x).toBeCloseTo(14135126.3, 0);
  expect(y).toBeCloseTo(4518366.5, 0);
});

test("40px 안의 캠핑장을 한 묶음으로 만든다", () => {
  const { layer, setCamps } = createCampLayer();
  setCamps([camp("1"), camp("2", { lng: 126.979 }), camp("busan", { lat: 35.18, lng: 129.08 })]);
  const clusters = layer.getSource();
  // 1픽셀 = 1000m
  clusters?.loadFeatures([-Infinity, -Infinity, Infinity, Infinity], 1000, "EPSG:3857" as never);
  const sizes = clusters?.getFeatures().map((f) => f.get("features").length);
  expect(sizes?.sort()).toEqual([1, 2]);
});

test("묶음은 개수를, 핀은 전기 여부를 색으로 보여 준다", () => {
  const cluster = (...powers: (boolean | null)[]) =>
    new Feature({ features: powers.map((hasPower) => new Feature({ hasPower })) });
  expect(
    campStyle(cluster(true, null, false))
      .getText()
      ?.getText(),
  ).toBe("3");
  expect(campStyle(cluster(true))).not.toBe(campStyle(cluster(null)));
  expect(campStyle(cluster(false))).toBe(campStyle(cluster(null)));
});

test("고른 핀에는 고른 순서대로 번호를 단다", () => {
  const cluster = (id: string) => {
    const member = new Feature({ hasPower: true });
    member.setId(id);
    return new Feature({ features: [member] });
  };
  expect(campStyle(cluster("b"), ["a", "b"]).getText()?.getText()).toBe("2");
  expect(campStyle(cluster("c"), ["a", "b"])).toBe(campStyle(cluster("c")));
});

test("이름은 핀이 하나일 때만 쓰고, 고른 핀이면 더 아래에 쓴다", () => {
  const member = new Feature({ name: "별빛캠핑장" });
  member.setId("a");
  const one = new Feature({ features: [member] });
  expect(nameStyle(one)?.getText()?.getText()).toBe("별빛캠핑장");
  const offset = (picked: string[]) => nameStyle(one, picked)?.getText()?.getOffsetY() ?? 0;
  expect(offset(["a"])).toBeGreaterThan(offset([]));
  expect(nameStyle(new Feature({ features: [member, member] }))).toBeUndefined();
});

test("고르자마자 풀어도 다른 핀의 크기는 그대로다", () => {
  const { layer, setPicked } = createCampLayer();
  const scale = (id: string) => {
    const member = new Feature({ hasPower: true });
    member.setId(id);
    const style = layer.getStyleFunction()?.(new Feature({ features: [member] }), 1) as Style;
    return style.getImage()?.getScale();
  };
  setPicked(["a"]);
  expect(scale("a")).toBeLessThan(1);
  setPicked([]);
  scale("a");
  expect(scale("b")).toBe(1);
});
