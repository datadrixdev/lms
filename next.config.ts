import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  outputFileTracingIncludes: {
    "/*": ["./data/**/*", "./public/**/*"],
    "/**": ["./data/**/*", "./public/**/*"],
  },
};

export default nextConfig;
