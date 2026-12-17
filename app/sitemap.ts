import type { MetadataRoute } from "next";
import { projects } from "./content";
import { projectUrl, SITE_UPDATED, SITE_URL } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(SITE_UPDATED),
      changeFrequency: "monthly",
      priority: 1,
      images: [`${SITE_URL}/og.jpg`],
    },
    ...projects.map((p) => ({
      url: projectUrl(p.id),
      lastModified: new Date(SITE_UPDATED),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: `${SITE_URL}/llms.txt`,
      lastModified: new Date(SITE_UPDATED),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}
