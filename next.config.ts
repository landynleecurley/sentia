import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The demo's "today": sample feedback is dated relative to the build, so the
  // dashboards always look current. Inlined at build time for server and client.
  env: {
    DEMO_TODAY: new Date().toISOString().slice(0, 10),
  },
};

export default nextConfig;
