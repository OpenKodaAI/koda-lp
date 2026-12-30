import type { MetadataRoute } from "next";
import { kodaSource, SITE_URL } from "@/koda/site";
import { allPages } from "@/lib/docs/nav";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = kodaSource.date;
  return [
    { url: SITE_URL, lastModified, priority: 1 },
    { url: `${SITE_URL}/docs`, lastModified, priority: 0.9 },
    ...allPages.map((page) => ({ url: `${SITE_URL}/docs/${page.slug}`, lastModified, priority: 0.7 })),
  ];
}
