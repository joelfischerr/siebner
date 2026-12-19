import { execFileSync } from "node:child_process";
import type { NextConfig } from "next";
import { withYak } from "@yak/react/withYak";

/** The commit this build is made from, shown in the settings. Empty without git, which hides it there. */
function commit(format: string) {
  try {
    return execFileSync("git", ["log", "-1", `--format=${format}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  env: { COMMIT_HASH: commit("%H"), COMMIT_DATE: commit("%cI") },
  output: "export",
  trailingSlash: true,
  // Set when the site lives in a subfolder, as on GitHub Pages: "/siebner".
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  reactStrictMode: true,
  devIndicators: false,
};

export default withYak({ prefix: "s" }, nextConfig);
