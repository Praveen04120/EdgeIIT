import type { MetadataRoute } from "next";
import { getCanonicalSiteUrl } from "@/data/config";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalSiteUrl();
  const host = new URL(baseUrl).host;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/student",
          "/student/",
          "/AB",
          "/AB/",
          "/coupon",
          "/coupon/",
          "/api",
          "/api/",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/student",
          "/student/",
          "/AB",
          "/AB/",
          "/coupon",
          "/coupon/",
          "/api",
          "/api/",
        ],
      },
      {
        userAgent: "Bingbot",
        allow: "/",
        disallow: [
          "/student",
          "/student/",
          "/AB",
          "/AB/",
          "/coupon",
          "/coupon/",
          "/api",
          "/api/",
        ],
      },
      {
        userAgent: "OAI-SearchBot",
        allow: "/",
        disallow: [
          "/student",
          "/student/",
          "/AB",
          "/AB/",
          "/coupon",
          "/coupon/",
          "/api",
          "/api/",
        ],
      },
      // Note: OAI-SearchBot governs OpenAI search discovery on public pages above.
      // GPTBot (model training crawler) is kept separately blocked from private routes below;
      // adjust allow/disallow explicitly if you want public marketing pages excluded from training.
      {
        userAgent: "GPTBot",
        allow: "/",
        disallow: [
          "/student",
          "/student/",
          "/AB",
          "/AB/",
          "/coupon",
          "/coupon/",
          "/api",
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: host,
  };
}
