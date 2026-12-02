import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL || "https://greenspark2026.local";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/submit", "/showcase", "/guidelines", "/privacy", "/terms"],
        disallow: ["/admin", "/judge", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
