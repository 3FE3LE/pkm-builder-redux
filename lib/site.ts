import { GAME_LANDING_LIST } from "@/lib/gameLanding";

const FALLBACK_SITE_URL = "https://pkmbuilder-redux.17suit.com";

export const siteConfig = {
  name: "Pokémon ROM Hack Team Builder: Blaze Black 2 Redux y Boundless Black 2",
  shortName: "BW2 Hack Team Builder",
  /** Título por defecto (home y páginas sin título propio). */
  defaultTitle: "Team Builder para Blaze Black 2 Redux, Volt White 2 Redux y Boundless Black 2",
  description:
    "Team builder y guía de run para los ROM hacks de Pokémon Black 2 / White 2: Blaze Black 2 Redux, Volt White 2 Redux y Boundless Black 2. Roster, cobertura, matchups, dex del hack y checkpoints.",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || FALLBACK_SITE_URL,
  keywords: [
    "pokemon rom hack team builder",
    "black 2 rom hack team builder",
    "pokemon team planner",
    "pokemon challenge mode planner",
    ...GAME_LANDING_LIST.flatMap((landing) => landing.keywords.slice(0, 4)),
  ],
} as const;

export function absoluteUrl(path = "/") {
  return `${siteConfig.siteUrl}${path.startsWith("/") ? path : `/${path}`}`;
}
