import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/config";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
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
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: host,
  };
}
