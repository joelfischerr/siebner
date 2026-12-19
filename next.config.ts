import type { NextConfig } from "next";
import { withYak } from "@yak/react/withYak";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  devIndicators: false,
};

export default withYak({ prefix: "s" }, nextConfig);
