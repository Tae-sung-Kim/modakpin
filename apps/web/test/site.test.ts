import { expect, test } from "vitest";
import { absoluteUrl } from "../lib/site.ts";

test.each([
  ["/", "http://localhost:3000/"],
  ["/camp/444", "http://localhost:3000/camp/444/"],
  ["/camp/444/", "http://localhost:3000/camp/444/"],
  ["/region/경기도", `http://localhost:3000/region/${encodeURIComponent("경기도")}/`],
  ["/sitemap.xml", "http://localhost:3000/sitemap.xml"],
])("absoluteUrl(%j) → %j", (path, expected) => {
  expect(absoluteUrl(path)).toBe(expected);
});
