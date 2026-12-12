import type { Metadata } from "next";

import { GAME_LANDING_LIST, type GameLanding } from "@/lib/gameLanding";
import { absoluteUrl, siteConfig } from "@/lib/site";

/** Metadata de la landing de un juego (título, descripción, canonical, OG propio). */
export function buildGameLandingMetadata(landing: GameLanding): Metadata {
  const url = absoluteUrl(landing.path);
  const ogImage = absoluteUrl(`${landing.path}/opengraph-image`);
  return {
    title: landing.title,
    description: landing.description,
    keywords: [...landing.keywords, "pokemon rom hack team builder"],
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: siteConfig.shortName,
      title: landing.title,
      description: landing.description,
      locale: "es_ES",
      images: [{ url: ogImage, width: 1200, height: 630, alt: landing.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: landing.title,
      description: landing.description,
      images: [ogImage],
    },
  };
}

function videoGame(name: string) {
  return { "@type": "VideoGame", name, gamePlatform: "Nintendo DS" };
}

/** JSON-LD: la herramienta (WebApplication) sobre el juego (VideoGame) y su breadcrumb. */
export function buildGameLandingJsonLd(landing: GameLanding) {
  const url = absoluteUrl(landing.path);
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: landing.title,
      url,
      description: landing.description,
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      inLanguage: "es",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      about: landing.aboutNames.map(videoGame),
      keywords: landing.keywords.join(", "),
      isPartOf: { "@type": "WebSite", name: siteConfig.name, url: absoluteUrl("/home") },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: absoluteUrl("/home") },
        { "@type": "ListItem", position: 2, name: landing.seoName, item: url },
      ],
    },
  ];
}

/** JSON-LD de la home: el sitio y la app, sobre todos los juegos soportados. */
export function buildHomeJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteConfig.name,
      alternateName: [siteConfig.shortName, ...GAME_LANDING_LIST.map((landing) => landing.title)],
      url: absoluteUrl("/home"),
      inLanguage: "es",
      description: siteConfig.description,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: siteConfig.defaultTitle,
      url: absoluteUrl("/home"),
      description: siteConfig.description,
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      inLanguage: "es",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      about: GAME_LANDING_LIST.flatMap((landing) => landing.aboutNames).map(videoGame),
      hasPart: GAME_LANDING_LIST.map((landing) => ({
        "@type": "WebPage",
        name: landing.title,
        url: absoluteUrl(landing.path),
      })),
    },
  ];
}
