import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // out/<경로>/index.html로 만든다. 절대 URL은 lib/site.ts의 absoluteUrl로 만든다
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@modakpin/camp-data", "@modakpin/map-core", "@modakpin/types"],
};

export default nextConfig;
