import type Style from "ol/style/Style";
import { expect, test } from "vitest";
import { createOriginLayer } from "../src/originLayer";

test("출발지를 이름과 함께 올리고, 다시 부르면 바꾼다", () => {
  const { source, setOrigins } = createOriginLayer();
  const icon = "data:image/svg+xml,<svg/>";
  setOrigins([
    { lat: 37.4, lng: 127.2, label: "민수네", icon },
    { lat: 36.3, lng: 127.4, label: "출발지 2", icon },
  ]);
  const labels = () =>
    source.getFeatures().map((feature) => (feature.getStyle() as Style).getText()?.getText());
  expect(labels()).toEqual(["민수네", "출발지 2"]);
  setOrigins([]);
  expect(labels()).toEqual([]);
});
