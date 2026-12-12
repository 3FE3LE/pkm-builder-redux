// Contenido de landing y SEO por juego. Isomórfico: lo usan páginas, metadata y OG images.
import type { GameId } from "@/lib/games";

export type GameLanding = {
  game: GameId;
  /** Ruta pública de la landing del juego. */
  path: string;
  /** Nombre comercial completo, como lo busca la gente. */
  seoName: string;
  /** Etiqueta corta para badges. */
  badge: string;
  /** Título de la página (se combina con el template del sitio). */
  title: string;
  description: string;
  /** Línea corta para cards y OG. */
  tagline: string;
  keywords: string[];
  /** Nombres del juego para `about` en JSON-LD. */
  aboutNames: string[];
  features: { title: string; body: string }[];
  credits: { body: string; linkLabel?: string; href?: string };
  sources: string[];
  /** Colores de acento para OG y cards. */
  accent: string;
};

export const GAME_LANDINGS: Record<GameId, GameLanding> = {
  redux: {
    game: "redux",
    path: "/redux",
    seoName: "Pokémon Blaze Black 2 Redux / Volt White 2 Redux",
    badge: "Redux v1.4.1",
    title: "Blaze Black 2 Redux / Volt White 2 Redux Team Builder",
    description:
      "Team builder y guía de run para Pokémon Blaze Black 2 Redux y Volt White 2 Redux: starters, cambios de tipos y stats, Challenge Mode, checkpoints, cobertura y matchups.",
    tagline: "Challenge Mode, cambios de Drayano y checkpoints de Unova.",
    keywords: [
      "pokemon blaze black 2 redux",
      "pokemon volt white 2 redux",
      "blaze black 2 redux team builder",
      "volt white 2 redux team builder",
      "blaze black 2 redux guide",
      "volt white 2 redux guide",
      "blaze black 2 redux pokemon changes",
      "blaze black 2 redux challenge mode",
      "pokemon redux team planner",
    ],
    aboutNames: ["Pokémon Blaze Black 2 Redux", "Pokémon Volt White 2 Redux"],
    features: [
      {
        title: "Cambios de Redux integrados",
        body: "Tipos, stats, habilidades y movesets modificados por el hack, con la diferencia frente al original.",
      },
      {
        title: "Challenge Mode por checkpoints",
        body: "Líderes, Team Plasma, Liga y rematches con sus equipos, ordenados según avanzas.",
      },
      {
        title: "Capturas y regalos por zona",
        body: "Encounters, gifts y trades de cada área para decidir el siguiente slot del equipo.",
      },
    ],
    credits: {
      body: "Redux fue desarrollado principalmente por AphexCubed en colaboración con Drayano. La app reorganiza la documentación incluida con el hack.",
    },
    sources: [
      "Pokemon Changes",
      "Move Changes",
      "Trainer Changes",
      "Wild Area Changes",
      "Gift Pokemon",
      "Trade Changes",
    ],
    accent: "rgb(190,255,120)",
  },
  bb2: {
    game: "bb2",
    path: "/boundless-black-2",
    seoName: "Pokémon Boundless Black 2",
    badge: "Boundless Black 2",
    title: "Boundless Black 2 Team Builder",
    description:
      "Team builder y guía de run para Pokémon Boundless Black 2: 1025 especies, megas y formas regionales, stats y movimientos de la ROM, level caps por medalla y checkpoints con los equipos de cada combate.",
    tagline: "Gen 1–9, megas, level caps y postgame en Johto.",
    keywords: [
      "pokemon boundless black 2",
      "boundless black 2",
      "boundless black 2 team builder",
      "boundless black 2 guide",
      "boundless black 2 dex",
      "boundless black 2 level caps",
      "boundless black 2 trainers",
      "boundless black 2 pokemon locations",
      "boundless black 2 rom hack",
    ],
    aboutNames: ["Pokémon Boundless Black 2"],
    features: [
      {
        title: "Dex completa de la ROM",
        body: "1025 especies con sus stats, habilidades y movimientos de Boundless, más megas, formas regionales y variantes propias como Pikachu Cosplay.",
      },
      {
        title: "Level caps y combates",
        body: "Checkpoints por medalla con el cap de nivel y los equipos de rivales, líderes, Alto Mando y postgame.",
      },
      {
        title: "Capturas por zona",
        body: "Encuentros salvajes, legendarios y regalos de cada área para planear el siguiente miembro del equipo.",
      },
    ],
    credits: {
      body: "Los datos de Boundless Black 2 salen de su documentación oficial: stats, movimientos, entrenadores, zonas y level caps.",
      linkLabel: "Documentación de Boundless Black 2",
      href: "https://magickappy.github.io/boundless-black-2/docs/",
    },
    sources: ["Pokédex de la ROM", "Movimientos", "Entrenadores", "Zonas salvajes", "Level caps", "MTs", "Legendarios"],
    accent: "rgb(255,196,94)",
  },
};

export const GAME_LANDING_LIST = [GAME_LANDINGS.redux, GAME_LANDINGS.bb2];
