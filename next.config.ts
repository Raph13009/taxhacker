import type { NextConfig } from "next";

/** Old URLs from before the six-section menu. Query strings (?scenario=) pass through. */
const MOVED: Record<string, string> = {
  "/marketplace": "/documents",
  "/strategy": "/scenarios",
  "/structure": "/scenarios/structure",
  "/redteam": "/scenarios/red-team",
  "/intel": "/law",
  "/knowledge": "/law/search",
  "/automations": "/settings/automations",
};

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
  async redirects() {
    return Object.entries(MOVED).map(([source, destination]) => ({ source, destination, permanent: false }));
  },
};

export default nextConfig;
