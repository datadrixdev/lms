import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://www.datadrix.com/lms",
      lastModified: new Date("2026-12-03T00:00:00.000Z"),
      changeFrequency: "weekly",
      priority: 1.0,
      images: [
        "https://res.cloudinary.com/dellsmpan/image/upload/v1795974822/datadrix/images/datadrix-hero.png",
        "https://res.cloudinary.com/dellsmpan/image/upload/v1795974823/datadrix/images/datadrix-logo.png",
      ],
    },
  ];
}
