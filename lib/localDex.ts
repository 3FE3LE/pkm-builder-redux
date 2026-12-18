import { existsSync, readFileSync, statSync } from "node:fs";
import type { GiftPokemon, ItemLocation, ItemShop, TradePokemon, WildArea } from "@/lib/docsSchema";
import { normalizeName } from "@/lib/domain/names";
import { DEFAULT_GAME_ID, getGameConfig, type GameId } from "@/lib/games";
import { resolveDataPath } from "@/lib/dataPaths";

type PokemonIndex = Record<string, unknown>;
type MoveIndex = Record<string, unknown>;
type ItemIndex = Record<string, unknown>;
type AbilityIndex = Record<string, unknown>;
type SpeciesList = Array<{ name: string; slug: string; dex: number; types: string[] }>;
type DexList = Array<{
  dex: number;
  name: string;
  slug: string;
  types: string[];
  abilities: string[];
  isLegendaryOrUnique?: boolean;
  hasTypeChanges: boolean;
  hasStatChanges: boolean;
  hasAbilityChanges: boolean;
}>;
type DexDocs = {
  wildAreas: WildArea[];
  gifts: GiftPokemon[];
  trades: TradePokemon[];
  itemLocations: ItemLocation[];
  itemShops?: ItemShop[];
};
export type PokemonAbilitySlots = {
  regular: string[];
  hidden: string[];
};

type GameDexCache = {
  pokemonIndex: PokemonIndex | null;
  canonicalPokemonIndex: PokemonIndex | null;
  canonicalPokemonReference: Record<string, any> | null;
  pokemonOverrides: Record<string, any> | null;
  moveIndex: MoveIndex | null;
  itemIndex: ItemIndex | null;
  abilityIndex: AbilityIndex | null;
  speciesList: SpeciesList | null;
  dexList: DexList | null;
  dexDocs: DexDocs | null;
  pokemonAbilitySlots: Map<string, PokemonAbilitySlots> | null;
  /** Firma de los archivos de datos con la que se llenó esta caché. */
  dataVersion: string | null;
};

const gameCaches = new Map<GameId, GameDexCache>();

function createEmptyCache(dataVersion: string | null): GameDexCache {
  return {
    pokemonIndex: null,
    canonicalPokemonIndex: null,
    canonicalPokemonReference: null,
    pokemonOverrides: null,
    moveIndex: null,
    itemIndex: null,
    abilityIndex: null,
    speciesList: null,
    dexList: null,
    dexDocs: null,
    pokemonAbilitySlots: null,
    dataVersion,
  };
}

/** Caché del juego; se vacía sola si cambió algún archivo de datos (útil al regenerar en dev). */
function getCache(game: GameId): GameDexCache {
  let cache = gameCaches.get(game);
  // En producción los datos no cambian: no hace falta revisar los archivos en cada llamada.
  if (cache && process.env.NODE_ENV === "production") {
    return cache;
  }
  const version = getLocalDexDataVersion(game);
  if (!cache || cache.dataVersion !== version) {
    cache = createEmptyCache(version);
    gameCaches.set(game, cache);
  }
  return cache;
}

/** Tipos de Gen 5 antes de Fairy: solo aplican a juegos con tabla de tipos de Gen 5 (Redux). */
const GEN5_PRE_FAIRY_TYPES: Record<string, string[]> = {
  cleffa: ["Normal"],
  clefairy: ["Normal"],
  clefable: ["Normal"],
  igglybuff: ["Normal"],
  jigglypuff: ["Normal"],
  wigglytuff: ["Normal"],
  togepi: ["Normal"],
  togetic: ["Normal", "Flying"],
  togekiss: ["Normal", "Flying"],
  azurill: ["Normal"],
  marill: ["Water"],
  azumarill: ["Water"],
  "mime-jr": ["Psychic"],
  "mime-jr.": ["Psychic"],
  "mr-mime": ["Psychic"],
  "mr-mime.": ["Psychic"],
  snubbull: ["Normal"],
  granbull: ["Normal"],
  ralts: ["Psychic"],
  kirlia: ["Psychic"],
  gardevoir: ["Psychic"],
  mawile: ["Steel"],
  cottonee: ["Grass"],
  whimsicott: ["Grass"],
};

const LOCAL_DEX_FILES = [
  "pokemon-index.json",
  "species-list.json",
  "dex-list.json",
  "dex-docs.json",
  "move-index.json",
  "item-index.json",
  "ability-index.json",
] as const;

function getLocalDexVersionFiles(game: GameId) {
  const files = getGameConfig(game).files;
  const referenceFiles = [
    files.pokemonCanonical,
    files.pokemonOverrides,
    files.pokemonLearnsets,
    files.movesCanonical,
    files.itemsCanonical,
    files.itemOverrides,
    files.romItems,
    files.abilitiesCanonical,
    files.abilityOverrides,
  ].filter((file): file is string => Boolean(file));
  return [
    ...LOCAL_DEX_FILES.map((file) => resolveDataPath(files.localDexDir, file)),
    ...referenceFiles.map((file) => resolveDataPath(files.referenceDir, file)),
  ];
}

function getFileVersionPart(filePath: string) {
  if (!existsSync(filePath)) {
    return `${filePath}:missing`;
  }

  const stats = statSync(filePath);
  return `${filePath}:${stats.mtimeMs}:${stats.size}`;
}

export function getLocalDexDataVersion(game: GameId = DEFAULT_GAME_ID) {
  return getLocalDexVersionFiles(game).map(getFileVersionPart).join("|");
}

function sortSpeciesList(list: SpeciesList) {
  return [...list].sort((left, right) => left.dex - right.dex || left.name.localeCompare(right.name));
}

function readJson(game: GameId, fileName: string) {
  const filePath = resolveDataPath(getGameConfig(game).files.localDexDir, fileName);
  if (!existsSync(filePath)) {
    if (fileName === "species-list.json") {
      return [];
    }
    return {};
  }
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function readReferenceJson(game: GameId, fileName: string | null | undefined) {
  if (!fileName) {
    return null;
  }
  const filePath = resolveDataPath(getGameConfig(game).files.referenceDir, fileName);
  if (!existsSync(filePath)) {
    return null;
  }
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function getPokemonOverrides(game: GameId) {
  const cache = getCache(game);
  if (!cache.pokemonOverrides) {
    cache.pokemonOverrides =
      (readReferenceJson(game, getGameConfig(game).files.pokemonOverrides) as Record<string, any> | null) ?? {};
  }
  return cache.pokemonOverrides;
}

function getCanonicalPokemonReference(game: GameId) {
  const cache = getCache(game);
  if (!cache.canonicalPokemonReference) {
    cache.canonicalPokemonReference =
      (readReferenceJson(game, getGameConfig(game).files.pokemonCanonical) as Record<string, any> | null) ?? {};
  }
  return cache.canonicalPokemonReference;
}

function normalize(input: string) {
  return normalizeName(input);
}

function dedupeAbilityNames(values: string[] = []) {
  const seen = new Set<string>();
  const next: string[] = [];

  values.forEach((value) => {
    const trimmed = String(value ?? "").trim();
    if (!trimmed || trimmed === "-") {
      return;
    }
    const key = normalizeName(trimmed);
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    next.push(trimmed);
  });

  return next;
}

function sanitizeAbilityNames(values: string[] = []) {
  return values
    .map((value) => String(value ?? "").trim())
    .filter((value) => value.length > 0 && value !== "-");
}

function partitionAbilitySlots(rawAbilities: string[] = [], availableAbilities?: string[]): PokemonAbilitySlots {
  const available =
    availableAbilities && availableAbilities.length
      ? dedupeAbilityNames(availableAbilities)
      : dedupeAbilityNames(rawAbilities);
  const availableKeys = new Set(available.map((ability) => normalizeName(ability)));

  const filterAvailable = (values: string[]) =>
    dedupeAbilityNames(values).filter((ability) => availableKeys.has(normalizeName(ability)));

  if (rawAbilities.length >= 3) {
    return {
      regular: filterAvailable(rawAbilities.slice(0, 2)),
      hidden: filterAvailable(rawAbilities.slice(2, 3)),
    };
  }

  if (rawAbilities.length === 2) {
    return {
      regular: filterAvailable(rawAbilities.slice(0, 1)),
      hidden: filterAvailable(rawAbilities.slice(1, 2)),
    };
  }

  return {
    regular: filterAvailable(rawAbilities.slice(0, 1)),
    hidden: [],
  };
}

function mergeMachines(canonical: any[] = [], redux: any[] = []) {
  return Array.from(
    new Map(
      [...canonical, ...redux].map((entry) => [
        `${entry.tab ?? "tm"}:${entry.source ?? ""}:${normalize(entry.move ?? "")}`,
        entry,
      ])
    ).values()
  );
}

function mergePokemonIndexes(
  fallbackIndex: Record<string, any>,
  localIndex: Record<string, any>,
) {
  if (!Object.keys(fallbackIndex).length) {
    return localIndex;
  }

  const merged = { ...fallbackIndex };

  for (const [key, localEntry] of Object.entries(localIndex)) {
    const fallbackEntry = fallbackIndex[key];
    merged[key] = fallbackEntry
      ? {
          ...fallbackEntry,
          ...localEntry,
          // Core dex/battle data must come from the fallback index because it is
          // rebuilt from canonical data plus Redux overrides. Local JSON can lag behind.
          types: fallbackEntry.types ?? localEntry.types ?? [],
          abilities: fallbackEntry.abilities ?? localEntry.abilities ?? [],
          stats: fallbackEntry.stats ?? localEntry.stats ?? null,
          learnsets: fallbackEntry.learnsets ?? localEntry.learnsets ?? null,
          nextEvolutions: localEntry.nextEvolutions ?? fallbackEntry.nextEvolutions ?? [],
          evolutionDetails: localEntry.evolutionDetails ?? fallbackEntry.evolutionDetails ?? [],
        }
      : localEntry;
  }

  return merged;
}

const SYNTHETIC_FORM_ENTRIES = {
  "deoxys-attack": {
    id: 10001,
    dex: 386,
    slug: "deoxys-attack",
    name: "Deoxys-Attack",
    types: ["Psychic"],
    abilities: ["Pressure"],
    stats: { hp: 50, atk: 180, def: 20, spa: 180, spd: 20, spe: 150, bst: 600 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "deoxys-defense": {
    id: 10002,
    dex: 386,
    slug: "deoxys-defense",
    name: "Deoxys-Defense",
    types: ["Psychic"],
    abilities: ["Pressure"],
    stats: { hp: 50, atk: 70, def: 160, spa: 70, spd: 160, spe: 90, bst: 600 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "deoxys-speed": {
    id: 10003,
    dex: 386,
    slug: "deoxys-speed",
    name: "Deoxys-Speed",
    types: ["Psychic"],
    abilities: ["Pressure"],
    stats: { hp: 50, atk: 95, def: 90, spa: 95, spd: 90, spe: 180, bst: 600 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "wormadam-sandy": {
    id: 10004,
    dex: 413,
    slug: "wormadam-sandy",
    name: "Wormadam-Sandy",
    types: ["Bug", "Ground"],
    abilities: ["Anticipation", "Overcoat"],
    stats: { hp: 60, atk: 79, def: 105, spa: 59, spd: 85, spe: 36, bst: 424 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "wormadam-trash": {
    id: 10005,
    dex: 413,
    slug: "wormadam-trash",
    name: "Wormadam-Trash",
    types: ["Bug", "Steel"],
    abilities: ["Anticipation", "Overcoat"],
    stats: { hp: 60, atk: 69, def: 95, spa: 69, spd: 95, spe: 36, bst: 424 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "shaymin-sky": {
    id: 10006,
    dex: 492,
    slug: "shaymin-sky",
    name: "Shaymin-Sky",
    types: ["Grass", "Flying"],
    abilities: ["Serene Grace"],
    stats: { hp: 100, atk: 103, def: 75, spa: 120, spd: 75, spe: 127, bst: 600 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "giratina-origin": {
    id: 10007,
    dex: 487,
    slug: "giratina-origin",
    name: "Giratina-Origin",
    types: ["Ghost", "Dragon"],
    abilities: ["Levitate"],
    stats: { hp: 150, atk: 120, def: 100, spa: 120, spd: 100, spe: 90, bst: 680 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  darmanitan: {
    id: 555,
    dex: 555,
    slug: "darmanitan",
    name: "Darmanitan",
    types: ["Fire"],
    abilities: ["Sheer Force", "Zen Mode"],
    stats: {
      hp: 105,
      atk: 140,
      def: 55,
      spa: 30,
      spd: 55,
      spe: 95,
      bst: 480,
    },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "darmanitan-zen": {
    id: 10017,
    dex: 555,
    slug: "darmanitan-zen",
    name: "Darmanitan-Zen",
    types: ["Fire", "Psychic"],
    abilities: ["Zen Mode"],
    stats: {
      hp: 105,
      atk: 30,
      def: 105,
      spa: 140,
      spd: 105,
      spe: 55,
      bst: 540,
    },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "rotom-heat": {
    id: 10008,
    dex: 479,
    slug: "rotom-heat",
    name: "Rotom-Heat",
    types: ["Electric", "Fire"],
    abilities: ["Levitate"],
    stats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86, bst: 520 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "rotom-wash": {
    id: 10009,
    dex: 479,
    slug: "rotom-wash",
    name: "Rotom-Wash",
    types: ["Electric", "Water"],
    abilities: ["Levitate"],
    stats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86, bst: 520 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "rotom-frost": {
    id: 10010,
    dex: 479,
    slug: "rotom-frost",
    name: "Rotom-Frost",
    types: ["Electric", "Ice"],
    abilities: ["Levitate"],
    stats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86, bst: 520 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "rotom-fan": {
    id: 10011,
    dex: 479,
    slug: "rotom-fan",
    name: "Rotom-Fan",
    types: ["Electric", "Flying"],
    abilities: ["Levitate"],
    stats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86, bst: 520 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "rotom-mow": {
    id: 10012,
    dex: 479,
    slug: "rotom-mow",
    name: "Rotom-Mow",
    types: ["Electric", "Grass"],
    abilities: ["Levitate"],
    stats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86, bst: 520 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "castform-sunny": {
    id: 10013,
    dex: 351,
    slug: "castform-sunny",
    name: "Castform-Sunny",
    types: ["Fire"],
    abilities: ["Forecast"],
    stats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70, bst: 420 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "castform-rainy": {
    id: 10014,
    dex: 351,
    slug: "castform-rainy",
    name: "Castform-Rainy",
    types: ["Water"],
    abilities: ["Forecast"],
    stats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70, bst: 420 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "castform-snowy": {
    id: 10015,
    dex: 351,
    slug: "castform-snowy",
    name: "Castform-Snowy",
    types: ["Ice"],
    abilities: ["Forecast"],
    stats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70, bst: 420 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "basculin-blue-striped": {
    id: 10016,
    dex: 550,
    slug: "basculin-blue-striped",
    name: "Basculin-Blue-Striped",
    types: ["Water"],
    abilities: ["Reckless", "Adaptability", "Mold Breaker"],
    stats: { hp: 70, atk: 92, def: 65, spa: 80, spd: 55, spe: 98, bst: 460 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "tornadus-therian": {
    id: 10019,
    dex: 641,
    slug: "tornadus-therian",
    name: "Tornadus-Therian",
    types: ["Flying"],
    abilities: ["Regenerator"],
    stats: { hp: 79, atk: 100, def: 80, spa: 110, spd: 90, spe: 121, bst: 580 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "thundurus-therian": {
    id: 10020,
    dex: 642,
    slug: "thundurus-therian",
    name: "Thundurus-Therian",
    types: ["Electric", "Flying"],
    abilities: ["Volt Absorb"],
    stats: { hp: 79, atk: 105, def: 70, spa: 145, spd: 80, spe: 101, bst: 580 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "landorus-therian": {
    id: 10021,
    dex: 645,
    slug: "landorus-therian",
    name: "Landorus-Therian",
    types: ["Ground", "Flying"],
    abilities: ["Intimidate"],
    stats: { hp: 89, atk: 145, def: 90, spa: 105, spd: 80, spe: 91, bst: 600 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "meloetta-pirouette": {
    id: 10018,
    dex: 648,
    slug: "meloetta-pirouette",
    name: "Meloetta-Pirouette",
    types: ["Normal", "Fighting"],
    abilities: ["Serene Grace"],
    stats: { hp: 100, atk: 128, def: 90, spa: 77, spd: 77, spe: 128, bst: 600 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "kyurem-black": {
    id: 10022,
    dex: 646,
    slug: "kyurem-black",
    name: "Kyurem-Black",
    types: ["Dragon", "Ice"],
    abilities: ["Teravolt"],
    stats: { hp: 125, atk: 170, def: 100, spa: 120, spd: 90, spe: 95, bst: 700 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "kyurem-white": {
    id: 10023,
    dex: 646,
    slug: "kyurem-white",
    name: "Kyurem-White",
    types: ["Dragon", "Ice"],
    abilities: ["Turboblaze"],
    stats: { hp: 125, atk: 120, def: 90, spa: 170, spd: 100, spe: 95, bst: 700 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
  "keldeo-resolute": {
    id: 10024,
    dex: 647,
    slug: "keldeo-resolute",
    name: "Keldeo-Resolute",
    types: ["Water", "Fighting"],
    abilities: ["Justified"],
    stats: { hp: 91, atk: 72, def: 90, spa: 129, spd: 90, spe: 108, bst: 580 },
    nextEvolutions: [],
    evolutionDetails: [],
  },
} satisfies Record<string, any>;

const BASE_FORM_SUFFIXES = [
  { name: /\s+standard$/i, slug: /-standard$/i },
  { name: /\s+incarnate$/i, slug: /-incarnate$/i },
  { name: /\s+normal$/i, slug: /-normal$/i },
  { name: /\s+plant$/i, slug: /-plant$/i },
  { name: /\s+land$/i, slug: /-land$/i },
  { name: /\s+altered$/i, slug: /-altered$/i },
  { name: /\s+red-striped$/i, slug: /-red-striped$/i },
  { name: /\s+red striped$/i, slug: /-red-striped$/i },
  { name: /\s+aria$/i, slug: /-aria$/i },
  { name: /\s+ordinary$/i, slug: /-ordinary$/i },
] as const;

export function getLocalPokemonIndex(game: GameId = DEFAULT_GAME_ID): PokemonIndex {
  const cache = getCache(game);
  const files = getGameConfig(game).files;
  if (!cache.pokemonIndex) {
    const localIndex = readJson(game, "pokemon-index.json");
    const canonical = getCanonicalPokemonReference(game);
    const reduxOverrides = getPokemonOverrides(game);
    const canonicalLearnsets =
      (readReferenceJson(game, files.pokemonLearnsets) as Record<string, any> | null) ?? {};
    const fallbackIndex = canonical ? buildPokemonIndex(canonical, reduxOverrides, canonicalLearnsets, getGameConfig(game).useSyntheticGen5Forms) : {};

    cache.pokemonIndex = Object.keys(localIndex).length
      ? mergePokemonIndexes(fallbackIndex, localIndex as Record<string, any>)
      : fallbackIndex;
  }
  return cache.pokemonIndex ?? {};
}

export function getCanonicalPokemonIndex(game: GameId = DEFAULT_GAME_ID): PokemonIndex {
  const cache = getCache(game);
  const files = getGameConfig(game).files;
  if (!cache.canonicalPokemonIndex) {
    const canonical = getCanonicalPokemonReference(game);
    const canonicalLearnsets =
      (readReferenceJson(game, files.pokemonLearnsets) as Record<string, any> | null) ?? {};
    cache.canonicalPokemonIndex = canonical ? buildPokemonIndex(canonical, null, canonicalLearnsets, getGameConfig(game).useSyntheticGen5Forms) : {};
  }
  return cache.canonicalPokemonIndex ?? {};
}

export function getHistoricalCanonicalTypes(
  canonicalPokemon: {
    name?: string;
    slug?: string;
    types?: string[];
  } | null | undefined,
  game: GameId = DEFAULT_GAME_ID,
) {
  if (game === "redux") {
    const legacyTypes =
      GEN5_PRE_FAIRY_TYPES[normalize(canonicalPokemon?.slug ?? "")] ??
      GEN5_PRE_FAIRY_TYPES[normalize(canonicalPokemon?.name ?? "")];
    if (legacyTypes) {
      return legacyTypes;
    }
  }

  return canonicalPokemon?.types ?? [];
}

export function getLocalMoveIndex(game: GameId = DEFAULT_GAME_ID): MoveIndex {
  const cache = getCache(game);
  const files = getGameConfig(game).files;
  if (!cache.moveIndex) {
    const localIndex = readJson(game, "move-index.json");
    const canonicalIndex = (readReferenceJson(game, files.movesCanonical) as MoveIndex | null) ?? {};
    cache.moveIndex = Object.keys(localIndex).length
      ? {
          ...canonicalIndex,
          ...localIndex,
        }
      : canonicalIndex;
  }
  return cache.moveIndex ?? {};
}

export function getLocalItemIndex(game: GameId = DEFAULT_GAME_ID): ItemIndex {
  const cache = getCache(game);
  const files = getGameConfig(game).files;
  if (!cache.itemIndex) {
    const localIndex = readJson(game, "item-index.json");
    if (Object.keys(localIndex).length) {
      cache.itemIndex = localIndex;
    } else {
      const canonical = (readReferenceJson(game, files.itemsCanonical) as Record<string, any> | null) ?? {};
      const romItems = files.romItems
        ? ((readReferenceJson(game, files.romItems) as Record<string, any> | null) ?? {})
        : {};
      const overrides = {
        ...romItems,
        ...((readReferenceJson(game, files.itemOverrides) as Record<string, any> | null) ?? {}),
      };
      cache.itemIndex = Object.fromEntries(
        Object.entries(canonical).map(([key, entry]) => [
          key,
          {
            ...entry,
            ...(overrides[key] ?? {}),
          },
        ])
      );

      for (const [key, entry] of Object.entries(overrides)) {
        if (!(key in cache.itemIndex)) {
          cache.itemIndex[key] = entry;
        }
      }
    }
  }
  return cache.itemIndex ?? {};
}

export function getLocalAbilityIndex(game: GameId = DEFAULT_GAME_ID): AbilityIndex {
  const cache = getCache(game);
  const files = getGameConfig(game).files;
  if (!cache.abilityIndex) {
    const localIndex = readJson(game, "ability-index.json");
    if (Object.keys(localIndex).length) {
      cache.abilityIndex = localIndex;
    } else {
      const canonical = (readReferenceJson(game, files.abilitiesCanonical) as Record<string, any> | null) ?? {};
      const overrides = (readReferenceJson(game, files.abilityOverrides) as Record<string, any> | null) ?? {};
      cache.abilityIndex = Object.fromEntries(
        Object.entries(canonical).map(([key, entry]) => [
          key,
          {
            ...entry,
            ...(overrides[key] ?? {}),
          },
        ])
      );

      for (const [key, entry] of Object.entries(overrides)) {
        if (!(key in cache.abilityIndex)) {
          cache.abilityIndex[key] = entry;
        }
      }
    }
  }
  return cache.abilityIndex ?? {};
}

export function getLocalSpeciesList(game: GameId = DEFAULT_GAME_ID): SpeciesList {
  const cache = getCache(game);
  const files = getGameConfig(game).files;
  if (!cache.speciesList) {
    const localList = readJson(game, "species-list.json");
    const hasCompleteShape =
      Array.isArray(localList) &&
      localList.every(
        (entry) =>
          entry &&
          typeof entry.name === "string" &&
          typeof entry.slug === "string" &&
          typeof entry.dex === "number" &&
          Array.isArray(entry.types),
      );

    if (hasCompleteShape && localList.length) {
      cache.speciesList = sortSpeciesList(localList);
    } else {
      const localPokemonIndex = readJson(game, "pokemon-index.json") as Record<string, any>;
      if (Object.keys(localPokemonIndex).length) {
        cache.speciesList = sortSpeciesList(
          Array.from(
            new Map(
              Object.values(localPokemonIndex).map((entry: any) => {
                const name = normalizeDexCatalogName(entry.name);
                const slug = normalizeDexCatalogSlug(entry.slug ?? entry.name);

                return [
                  slug,
                  {
                    name,
                    slug,
                    dex: entry.dex ?? entry.id ?? 0,
                    types: entry.types ?? [],
                  },
                ] as const;
              }),
            ).values(),
          ),
        );
      } else {
        const canonical = getCanonicalPokemonReference(game);
        cache.speciesList = canonical
          ? sortSpeciesList(
              Array.from(
                new Map(
                  Object.values(canonical).map((entry: any) => {
                    const name = normalizeDexCatalogName(entry.name);
                    const slug = normalizeDexCatalogSlug(entry.slug ?? entry.name);

                    return [
                      slug,
                      {
                        name,
                        slug,
                        dex: entry.dex ?? entry.id ?? 0,
                        types: overrideTypes(game, entry, canonical),
                      },
                    ] as const;
                  }),
                ).values(),
              ),
            )
          : [];
      }
    }
  }
  return cache.speciesList ?? [];
}

export function getLocalDexDocs(game: GameId = DEFAULT_GAME_ID): DexDocs {
  const cache = getCache(game);
  if (!cache.dexDocs) {
    const localDocs = readJson(game, "dex-docs.json") as Partial<DexDocs>;
    cache.dexDocs = {
      wildAreas: Array.isArray(localDocs?.wildAreas) ? localDocs.wildAreas : [],
      gifts: Array.isArray(localDocs?.gifts) ? localDocs.gifts : [],
      trades: Array.isArray(localDocs?.trades) ? localDocs.trades : [],
      itemLocations: Array.isArray(localDocs?.itemLocations)
        ? localDocs.itemLocations
        : Array.isArray((localDocs as any)?.locations)
          ? (localDocs as any).locations
          : [],
      itemShops: Array.isArray(localDocs?.itemShops) ? localDocs.itemShops : [],
    };
  }

  return cache.dexDocs;
}

export function getLocalDexList(game: GameId = DEFAULT_GAME_ID): DexList {
  const cache = getCache(game);
  if (!cache.dexList) {
    const localDexList = readJson(game, "dex-list.json");
    if (
      Array.isArray(localDexList) &&
      localDexList.length &&
      localDexList.every(
        (entry) =>
          entry &&
          typeof entry === "object" &&
          typeof entry.name === "string" &&
          typeof entry.slug === "string" &&
          typeof entry.dex === "number",
      )
    ) {
      cache.dexList = localDexList as DexList;
      return cache.dexList;
    }

    const speciesList = getLocalSpeciesList(game);
    const localPokemonIndex = getLocalPokemonIndex(game) as Record<string, any>;
    const canonical = getCanonicalPokemonReference(game);
    const overrides = getPokemonOverrides(game);

    cache.dexList = speciesList.map((species) => {
      const localPokemon =
        localPokemonIndex[normalize(species.slug)] ??
        localPokemonIndex[normalize(species.name)] ??
        null;
      const canonicalPokemon =
        canonical[String(species.dex).padStart(3, "0")] ??
        canonical[normalize(species.slug)] ??
        canonical[normalize(species.name)] ??
        null;
      const currentTypes = species.types ?? [];
      const currentAbilities =
        localPokemon?.abilities ??
        canonicalPokemon?.abilities ??
        [];
      const currentStats =
        localPokemon?.stats ??
        canonicalPokemon?.stats ??
        null;

      return {
        dex: species.dex,
        name: species.name,
        slug: species.slug,
        types: currentTypes,
        abilities: currentAbilities,
        hasTypeChanges: !sameStringList(
          currentTypes,
          getHistoricalCanonicalTypes(canonicalPokemon, game),
        ),
        hasStatChanges: !sameStats(
          currentStats,
          canonicalPokemon?.stats ?? null,
        ),
        hasAbilityChanges: !sameStringList(
          currentAbilities,
          canonicalPokemon?.abilities ?? [],
        ),
      };
    });
  }

  return cache.dexList;
}

export function getPokemonAbilitySlots(
  speciesOrSlug: string,
  game: GameId = DEFAULT_GAME_ID,
): PokemonAbilitySlots {
  const cache = getCache(game);
  const normalizedKey = normalize(speciesOrSlug);
  if (!cache.pokemonAbilitySlots) {
    cache.pokemonAbilitySlots = new Map();
  }
  const slotsCache = cache.pokemonAbilitySlots;
  const cached = slotsCache.get(normalizedKey);
  if (cached) {
    return cached;
  }

  const localPokemonIndex = getLocalPokemonIndex(game) as Record<string, any>;
  const canonical = getCanonicalPokemonReference(game);
  const overrides = getPokemonOverrides(game);

  const localPokemon =
    localPokemonIndex[normalizedKey] ??
    localPokemonIndex[normalize(speciesOrSlug)] ??
    null;

  const canonicalPokemon =
    canonical[String(localPokemon?.dex ?? "").padStart(3, "0")] ??
    canonical[normalize(localPokemon?.slug ?? "")] ??
    canonical[normalize(localPokemon?.name ?? "")] ??
    canonical[normalizedKey] ??
    null;

  const override =
    overrides[normalize(localPokemon?.slug ?? "")] ??
    overrides[normalize(localPokemon?.name ?? "")] ??
    overrides[normalizedKey] ??
    null;

  const rawAbilities = dedupeAbilityNames(
    localPokemon?.abilities ?? [],
  );
  const rawSlots = sanitizeAbilityNames(
    override?.complete?.abilities ??
      canonicalPokemon?.abilities ??
      localPokemon?.abilities ??
      [],
  );
  const availableAbilities = dedupeAbilityNames(localPokemon?.abilities ?? rawAbilities);
  const slots = partitionAbilitySlots(rawSlots, availableAbilities);

  if (!slots.regular.length && !slots.hidden.length && availableAbilities.length) {
    const fallbackSlots = availableAbilities.length >= 2
      ? {
          regular: availableAbilities.slice(0, 1),
          hidden: availableAbilities.slice(1),
        }
      : {
          regular: availableAbilities,
          hidden: [],
        };
    slotsCache.set(normalizedKey, fallbackSlots);
    return fallbackSlots;
  }

  slotsCache.set(normalizedKey, slots);
  return slots;
}

function sameStringList(left: string[] = [], right: string[] = []) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every(
    (value, index) => normalize(value) === normalize(right[index] ?? ""),
  );
}

function sameStats(
  left:
    | { hp?: number; atk?: number; def?: number; spa?: number; spd?: number; spe?: number; bst?: number }
    | null
    | undefined,
  right:
    | { hp?: number; atk?: number; def?: number; spa?: number; spd?: number; spe?: number; bst?: number }
    | null
    | undefined,
) {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}

function overrideTypes(game: GameId, entry: any, canonical: Record<string, any> | null) {
  const overrides = getPokemonOverrides(game);
  const key = normalize(entry.slug ?? entry.name);
  return overrides[key]?.complete?.types ?? canonical?.[String(entry.dex).padStart(3, "0")]?.types ?? entry.types ?? [];
}

function buildPokemonIndex(
  canonical: Record<string, any>,
  reduxOverrides: Record<string, any> | null,
  canonicalLearnsets: Record<string, any>,
  useSyntheticForms = true,
) {
  const index: Record<string, any> = {};

  for (const entry of Object.values(canonical)) {
    const key = normalize(entry.slug ?? entry.name);
    if (reduxOverrides?.[key]?.hidden) {
      continue;
    }
    const hydrated = {
      ...entry,
      types: reduxOverrides?.[key]?.complete?.types ?? entry.types,
      stats: reduxOverrides?.[key]?.complete?.stats ?? entry.stats,
      abilities: reduxOverrides?.[key]?.complete?.abilities ?? entry.abilities,
      learnsets: (() => {
        const canonicalEntryLearnsets = canonicalLearnsets[key] ?? {
          levelUp: [],
          machines: [],
        };
        const reduxLearnsets = reduxOverrides?.[key]?.learnsets ?? {
          levelUp: [],
          machines: [],
        };
        return {
          levelUp:
            reduxLearnsets.levelUp?.length > 0
              ? reduxLearnsets.levelUp
              : canonicalEntryLearnsets.levelUp ?? [],
          machines: reduxLearnsets.replaceMachines
            ? reduxLearnsets.machines ?? []
            : mergeMachines(
                canonicalEntryLearnsets.machines ?? [],
                reduxLearnsets.machines ?? [],
              ),
          ...((reduxLearnsets.eggMoves ?? canonicalEntryLearnsets.eggMoves)
            ? { eggMoves: reduxLearnsets.eggMoves ?? canonicalEntryLearnsets.eggMoves }
            : {}),
        };
      })(),
      ...(reduxOverrides?.[key]?.evolutionDetails
        ? {
            nextEvolutions: reduxOverrides[key].nextEvolutions ?? [],
            evolutionDetails: reduxOverrides[key].evolutionDetails,
          }
        : {}),
      ...(reduxOverrides?.[key]?.tag ? { tag: reduxOverrides[key].tag } : {}),
      // La ROM manda sobre qué objeto/movimiento activa la forma (megas, Gigamax).
      ...(reduxOverrides?.[key]?.requiredItem ? { requiredItem: reduxOverrides[key].requiredItem } : {}),
      ...(reduxOverrides?.[key]?.requiredMove ? { requiredMove: reduxOverrides[key].requiredMove } : {}),
    };

    index[key] = hydrated;

    const aliasCandidates = BASE_FORM_SUFFIXES.flatMap((suffix) => [
      normalize(String(entry.name ?? "").replace(suffix.name, "")),
      normalize(String(entry.slug ?? "").replace(suffix.slug, "")),
    ]);
    for (const alias of aliasCandidates) {
      if (alias && alias !== key && !index[alias]) {
        index[alias] = hydrated;
      }
    }
  }

  // Formas que solo existen en la ROM (p. ej. megas nuevas): `entry` trae el registro completo.
  for (const [key, override] of Object.entries(reduxOverrides ?? {})) {
    if (key.startsWith("_") || index[key] || !override?.entry || override.hidden) {
      continue;
    }
    index[key] = {
      nextEvolutions: override.nextEvolutions ?? [],
      evolutionDetails: override.evolutionDetails ?? [],
      ...override.entry,
      ...(override.tag ? { tag: override.tag } : {}),
      slug: override.entry.slug ?? key,
      learnsets: override.learnsets ?? canonicalLearnsets[key] ?? { levelUp: [], machines: [] },
    };
  }

  inheritEggMoves(index);

  if (useSyntheticForms) {
    hydrateSyntheticForms(index);
  }

  return index;
}

/**
 * Los datos solo listan los movimientos huevo en la primera fase (Hatenna, no Hatterene), pero se
 * conservan al evolucionar: cada evolución recibe los de sus fases previas además de los suyos.
 */
function inheritEggMoves(index: Record<string, any>) {
  const entries = Array.from(new Set(Object.values(index)));
  const evolutionTargets = new Set<any>();
  for (const entry of entries) {
    for (const name of entry.nextEvolutions ?? []) {
      const target = index[normalize(name)];
      if (target && target !== entry) {
        evolutionTargets.add(target);
      }
    }
  }

  const visited = new Set<any>();
  const propagate = (entry: any, inherited: string[]) => {
    if (visited.has(entry)) {
      return;
    }
    visited.add(entry);
    const own: string[] = entry.learnsets?.eggMoves ?? [];
    const seen = new Set(own.map(normalize));
    const eggMoves = [...own, ...inherited.filter((move) => !seen.has(normalize(move)))];
    if (eggMoves.length && entry.learnsets) {
      entry.learnsets = { ...entry.learnsets, eggMoves };
    }
    for (const name of entry.nextEvolutions ?? []) {
      const target = index[normalize(name)];
      if (target && target !== entry) {
        propagate(target, eggMoves);
      }
    }
  };

  for (const entry of entries) {
    if (!evolutionTargets.has(entry)) {
      propagate(entry, []);
    }
  }
}

function hydrateSyntheticForms(index: Record<string, any>) {
  const copyBaseForm = (baseKey: string, syntheticKey: keyof typeof SYNTHETIC_FORM_ENTRIES) => {
    const base = index[baseKey];
    const synthetic = SYNTHETIC_FORM_ENTRIES[syntheticKey];
    if (!base || !synthetic) {
      return;
    }

    index[syntheticKey] = {
      ...base,
      ...synthetic,
      learnsets: base.learnsets,
    };
    index[normalize(synthetic.name)] = index[syntheticKey];
  };

  copyBaseForm("darmanitan", "darmanitan");
  copyBaseForm("darmanitan", "darmanitan-zen");
  copyBaseForm("deoxys", "deoxys-attack");
  copyBaseForm("deoxys", "deoxys-defense");
  copyBaseForm("deoxys", "deoxys-speed");
  copyBaseForm("wormadam", "wormadam-sandy");
  copyBaseForm("wormadam", "wormadam-trash");
  copyBaseForm("shaymin", "shaymin-sky");
  copyBaseForm("giratina", "giratina-origin");
  copyBaseForm("rotom", "rotom-heat");
  copyBaseForm("rotom", "rotom-wash");
  copyBaseForm("rotom", "rotom-frost");
  copyBaseForm("rotom", "rotom-fan");
  copyBaseForm("rotom", "rotom-mow");
  copyBaseForm("castform", "castform-sunny");
  copyBaseForm("castform", "castform-rainy");
  copyBaseForm("castform", "castform-snowy");
  copyBaseForm("basculin", "basculin-blue-striped");
  copyBaseForm("meloetta", "meloetta-pirouette");
  copyBaseForm("tornadus-incarnate", "tornadus-therian");
  copyBaseForm("thundurus-incarnate", "thundurus-therian");
  copyBaseForm("landorus-incarnate", "landorus-therian");
  copyBaseForm("kyurem", "kyurem-black");
  copyBaseForm("kyurem", "kyurem-white");
  copyBaseForm("keldeo", "keldeo-resolute");
}

function normalizeDexCatalogName(name: string) {
  return BASE_FORM_SUFFIXES.reduce(
    (value, suffix) => value.replace(suffix.name, ""),
    name,
  );
}

function normalizeDexCatalogSlug(slug: string) {
  return BASE_FORM_SUFFIXES.reduce(
    (value, suffix) => value.replace(suffix.slug, ""),
    normalize(slug),
  );
}
