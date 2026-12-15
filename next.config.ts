import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The demo's "now": sample feedback is dated relative to the build, so the
  // dashboards always look current. Inlined at build time for server and client.
  env: {
    DEMO_NOW: String(Date.now()),
  },
};

export default nextConfig;
