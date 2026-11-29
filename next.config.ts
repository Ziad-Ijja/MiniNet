import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep local `next start` supported; only the Docker build needs traced output.
  output: process.env.MININET_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  // Keep the project's reviewed agent instructions under our control.
  agentRules: false,
};

export default nextConfig;
