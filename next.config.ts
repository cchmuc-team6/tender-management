import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // node:sqlite and mammoth must stay server-side Node modules.
  serverExternalPackages: ["mammoth"],
  experimental: {
    // Uploads pass through the Basic Auth proxy; allow tender document bundles.
    proxyClientMaxBodySize: "30mb",
  },
};

export default nextConfig;
