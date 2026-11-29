import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/lms",
  serverExternalPackages: ["better-sqlite3"],
  outputFileTracingIncludes: {
    "/*": ["./data/**/*", "./public/**/*"],
    "/**": ["./data/**/*", "./public/**/*"],
  },
  async redirects() {
    return [
      {
        source: "/",
        destination: "/lms",
        basePath: false,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
