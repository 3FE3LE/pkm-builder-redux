import type { MetadataRoute } from "next";

import { GAME_LANDING_LIST } from "@/lib/gameLanding";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return [
    { url: absoluteUrl("/home"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...GAME_LANDING_LIST.map((landing) => ({
      url: absoluteUrl(landing.path),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    { url: absoluteUrl("/onboarding"), lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/team"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/team/dex"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
  ];
}
