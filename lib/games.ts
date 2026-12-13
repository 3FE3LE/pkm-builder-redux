// Registro de juegos soportados. Isomórfico: sin imports de node.

export const GAME_IDS = ["redux", "bb2"] as const;
export type GameId = (typeof GAME_IDS)[number];

export const DEFAULT_GAME_ID: GameId = "redux";
export const GAME_COOKIE = "pkm-game";

export type GameDataFiles = {
  /** Directorio de índices construidos (relativo a la raíz del repo). */
  localDexDir: string;
  /** Directorio de data canónica + overrides (relativo a la raíz del repo). */
  referenceDir: string;
  /** Documentación del hack parseada en runtime (solo Redux por ahora). */
  docsDir: string | null;
  pokemonCanonical: string;
  pokemonOverrides: string;
  pokemonLearnsets: string;
  movesCanonical: string;
  itemsCanonical: string;
  itemOverrides: string;
  /** Objetos generados de la ROM que la base no trae (piedras de forma). */
  romItems?: string;
  abilitiesCanonical: string;
  abilityOverrides: string;
};

export type GameConfig = {
  id: GameId;
  /** Nombre corto para UI ("Redux", "Boundless"). */
  shortName: string;
  /** Nombre completo del hack. */
  fullName: string;
  /** Etiqueta de la dex en UI. */
  dexLabel: string;
  /** Checkpoint inicial de una run nueva. */
  defaultMilestoneId: string;
  /** Formas sintéticas Gen 5 que Redux necesita fabricar a mano. */
  useSyntheticGen5Forms: boolean;
  files: GameDataFiles;
};

export const GAMES: Record<GameId, GameConfig> = {
  redux: {
    id: "redux",
    shortName: "Redux",
    fullName: "Blaze Black 2 / Volt White 2 Redux",
    dexLabel: "Redux Dex",
    defaultMilestoneId: "floccesy",
    useSyntheticGen5Forms: true,
    files: {
      localDexDir: "data/local-dex",
      referenceDir: "data/reference",
      docsDir: "Documentation",
      pokemonCanonical: "pokemon-canonical-gen5.json",
      pokemonOverrides: "pokemon-redux-overrides-gen5.json",
      pokemonLearnsets: "pokemon-canonical-learnsets-gen5.json",
      movesCanonical: "moves-canonical.json",
      itemsCanonical: "items-canonical.json",
      itemOverrides: "item-redux-overrides.json",
      abilitiesCanonical: "abilities-canonical.json",
      abilityOverrides: "ability-redux-overrides.json",
    },
  },
  bb2: {
    id: "bb2",
    shortName: "Boundless",
    fullName: "Boundless Black 2",
    dexLabel: "Boundless Dex",
    defaultMilestoneId: "bb2-0",
    useSyntheticGen5Forms: false,
    files: {
      localDexDir: "data/games/bb2/local-dex",
      referenceDir: "data/games/bb2/reference",
      docsDir: null,
      pokemonCanonical: "pokemon-canonical.json",
      pokemonOverrides: "pokemon-overrides.json",
      pokemonLearnsets: "pokemon-canonical-learnsets.json",
      movesCanonical: "moves-canonical.json",
      itemsCanonical: "items-canonical.json",
      itemOverrides: "item-overrides.json",
      romItems: "rom-items.json",
      abilitiesCanonical: "abilities-canonical.json",
      abilityOverrides: "ability-overrides.json",
    },
  },
};

export function isGameId(value: unknown): value is GameId {
  return typeof value === "string" && (GAME_IDS as readonly string[]).includes(value);
}

export function resolveGameId(value: unknown): GameId {
  return isGameId(value) ? value : DEFAULT_GAME_ID;
}

export function getGameConfig(game?: GameId | null): GameConfig {
  return GAMES[resolveGameId(game)];
}

/** Sufijo `&game=…` para la API de la dex; vacío para el juego por defecto. */
export function gameQuerySuffix(game: GameId | undefined) {
  const resolved = resolveGameId(game);
  return resolved === DEFAULT_GAME_ID ? "" : `&game=${resolved}`;
}
