import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Keep the project's reviewed agent instructions under our control.
  agentRules: false,
};

export default nextConfig;
