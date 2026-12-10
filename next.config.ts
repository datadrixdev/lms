import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/lms",
  compress: true,
  productionBrowserSourceMaps: true,
  experimental: {
    cssChunking: "graph",
    inlineCss: true,
  },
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
  async headers() {
    return [
      {
        source: "/((?!api|_next/static|_next/image|fonts|images|favicon.ico).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-cache, max-age=0, must-revalidate",
          },
        ],
      },
    ];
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
