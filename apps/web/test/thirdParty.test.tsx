import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { AdSlot } from "../components/AdSlot.tsx";
import { Analytics } from "../components/Analytics.tsx";
import { GearLinks } from "../components/GearLinks.tsx";

test("값이 없으면 광고, 통계, 제휴 영역을 그리지 않는다", () => {
  expect(renderToStaticMarkup(<AdSlot unit={undefined} width={320} height={100} />)).toBe("");
  expect(renderToStaticMarkup(<Analytics token="" />)).toBe("");
  expect(renderToStaticMarkup(<GearLinks links={[]} />)).toBe("");
});

test("값이 있으면 그린다", () => {
  expect(renderToStaticMarkup(<AdSlot unit="DAN-1" width={320} height={100} />)).toContain(
    'data-ad-unit="DAN-1"',
  );
  expect(renderToStaticMarkup(<Analytics token="abc" />)).toContain("beacon.min.js");
});

test("제휴 링크에는 수수료 고지와 sponsored 표시가 붙는다", () => {
  const html = renderToStaticMarkup(
    <GearLinks links={[{ name: "랜턴", url: "https://example.com/1" }]} />,
  );
  expect(html).toContain("수수료를 제공받습니다");
  expect(html).toContain('rel="sponsored nofollow noopener"');
});
