import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingIncludes: {
    "/api/progress-photos/[id]": ["./data/private-progress-photos/**/*"],
  },
};

export default nextConfig;
