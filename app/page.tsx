import type { Metadata } from "next";

import { HomeLanding } from "@/components/home/HomeLanding";
import { JsonLd } from "@/components/home/landingParts";
import { GAME_LANDING_LIST } from "@/lib/gameLanding";
import { buildHomeJsonLd } from "@/lib/landingSeo";
import { absoluteUrl, siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: siteConfig.defaultTitle },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords, ...GAME_LANDING_LIST.flatMap((landing) => landing.keywords)],
  alternates: {
    canonical: absoluteUrl("/"),
  },
  openGraph: {
    url: absoluteUrl("/"),
    title: siteConfig.defaultTitle,
    description: siteConfig.description,
  },
  twitter: {
    title: siteConfig.defaultTitle,
    description: siteConfig.description,
  },
};

export default function RootPage() {
  return (
    <>
      {buildHomeJsonLd().map((data, index) => (
        <JsonLd key={index} data={data} />
      ))}
      <HomeLanding />
    </>
  );
}
