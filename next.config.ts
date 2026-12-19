import type { NextConfig } from "next";
import { withYak } from "@yak/react/withYak";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // Set when the site lives in a subfolder, as on GitHub Pages: "/siebner".
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  reactStrictMode: true,
  devIndicators: false,
};

export default withYak({ prefix: "s" }, nextConfig);
