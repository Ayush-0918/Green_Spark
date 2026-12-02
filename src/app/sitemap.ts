import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL || "https://greenspark2026.local";
  const routes = [
    "",
    "/submit",
    "/showcase",
    "/guidelines",
    "/privacy",
    "/terms",
  ];

  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date("2026-12-02T00:00:00+05:30"),
    changeFrequency: route === "/showcase" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : 0.8,
  }));
}
