import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
  const lastUpdated = new Date("2026-10-29T00:00:00.000Z");

  return [
    {
      url: `${baseUrl}`,
      lastModified: lastUpdated,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: lastUpdated,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms-and-conditions`,
      lastModified: lastUpdated,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
