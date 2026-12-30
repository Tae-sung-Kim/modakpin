import type { MetadataRoute } from "next";
import { campUrl } from "@/lib/campSeo";
import { groupBySido, regionPath } from "@/lib/regions";
import { absoluteUrl } from "@/lib/site";
import { allCamps } from "@/lib/snapshot";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    absoluteUrl("/"),
    absoluteUrl("/region"),
    absoluteUrl("/privacy"),
    ...groupBySido(allCamps).map(([sido]) => absoluteUrl(regionPath(sido))),
    ...allCamps.map(campUrl),
  ].map((url) => ({ url }));
}
