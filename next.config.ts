import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/lms",
  compress: true,
  productionBrowserSourceMaps: true,
  turbopack: {
    resolveAlias: {
      "next/dist/build/polyfills/polyfill-module": "./src/lib/empty-polyfill.js",
      "../build/polyfills/polyfill-module": "./src/lib/empty-polyfill.js",
    },
  },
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
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/((?!api|_next/static|_next/image|fonts|images|favicon.ico|manifest.webmanifest|robots.txt|sitemap.xml).*)",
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
