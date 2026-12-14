import type { MetadataRoute } from "next";
import { SITE_UPDATED, SITE_URL } from "./seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(SITE_UPDATED),
      changeFrequency: "monthly",
      priority: 1,
      images: [`${SITE_URL}/og.jpg`],
    },
    {
      url: `${SITE_URL}/llms.txt`,
      lastModified: new Date(SITE_UPDATED),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}
