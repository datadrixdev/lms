import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/lms",
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "www.datadrix.com",
      },
    ],
  },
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
