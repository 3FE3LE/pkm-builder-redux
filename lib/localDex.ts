import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { GiftPokemon, ItemLocation, TradePokemon, WildArea } from "@/lib/docsSchema";
import { DEFAULT_GAME_ID, getGameConfig, type GameId } from "@/lib/games";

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
  hasTypeChanges: boolean;
  hasStatChanges: boolean;
  hasAbilityChanges: boolean;
}>;
type DexDocs = {
  wildAreas: WildArea[];
  gifts: GiftPokemon[];
  trades: TradePokemon[];
  itemLocations: ItemLocation[];
};

type GameDexCache = {
  pokemonIndex: PokemonIndex | null;
  canonicalPokemonIndex: PokemonIndex | null;
  moveIndex: MoveIndex | null;
  itemIndex: ItemIndex | null;
  abilityIndex: AbilityIndex | null;
  speciesList: SpeciesList | null;
  dexList: DexList | null;
  dexDocs: DexDocs | null;
};

const gameCaches = new Map<GameId, GameDexCache>();

function getCache(game: GameId): GameDexCache {
  let cache = gameCaches.get(game);
  if (!cache) {
    cache = {
      pokemonIndex: null,
      canonicalPokemonIndex: null,
      moveIndex: null,
      itemIndex: null,
      abilityIndex: null,
      speciesList: null,
      dexList: null,
      dexDocs: null,
    };
    gameCaches.set(game, cache);
  }
  return cache;
}

function sortSpeciesList(list: SpeciesList) {
  return [...list].sort((left, right) => left.dex - right.dex || left.name.localeCompare(right.name));
}

function readJson(game: GameId, fileName: string) {
  const filePath = path.join(process.cwd(), getGameConfig(game).files.localDexDir, fileName);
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
  const filePath = path.join(process.cwd(), getGameConfig(game).files.referenceDir, fileName);
  if (!existsSync(filePath)) {
    return null;
  }
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function normalize(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.:]/g, "")
    .replace(/\s+/g, "-");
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
    const canonical = readReferenceJson(game, files.pokemonCanonical) as Record<string, any> | null;
    const reduxOverrides = readReferenceJson(game, files.pokemonOverrides) as Record<string, any> | null;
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
    const canonical = readReferenceJson(game, files.pokemonCanonical) as Record<string, any> | null;
    const canonicalLearnsets =
      (readReferenceJson(game, files.pokemonLearnsets) as Record<string, any> | null) ?? {};
    cache.canonicalPokemonIndex = canonical ? buildPokemonIndex(canonical, null, canonicalLearnsets, getGameConfig(game).useSyntheticGen5Forms) : {};
  }
  return cache.canonicalPokemonIndex ?? {};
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
        const canonical = readReferenceJson(game, files.pokemonCanonical) as Record<string, any> | null;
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
      itemLocations: Array.isArray(localDocs?.itemLocations) ? localDocs.itemLocations : [],
    };
  }

  return cache.dexDocs;
}

export function getLocalDexList(game: GameId = DEFAULT_GAME_ID): DexList {
  const cache = getCache(game);
  const files = getGameConfig(game).files;
  if (!cache.dexList) {
    const speciesList = getLocalSpeciesList(game);
    const canonical = (readReferenceJson(game, files.pokemonCanonical) as Record<
      string,
      any
    > | null) ?? {};
    const overrides = (readReferenceJson(game, files.pokemonOverrides,
    ) as Record<string, any> | null) ?? {};

    cache.dexList = speciesList.map((species) => {
      const canonicalPokemon =
        canonical[String(species.dex).padStart(3, "0")] ??
        canonical[normalize(species.slug)] ??
        canonical[normalize(species.name)] ??
        null;
      const override = overrides[normalize(species.slug)] ?? overrides[normalize(species.name)] ?? null;
      const currentTypes = species.types ?? [];
      const currentAbilities =
        override?.complete?.abilities ??
        canonicalPokemon?.abilities ??
        [];
      const currentStats =
        override?.complete?.stats ??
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
          canonicalPokemon?.types ?? [],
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
  const overrides = (readReferenceJson(game, getGameConfig(game).files.pokemonOverrides) as Record<string, any> | null) ?? {};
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
          ...(reduxLearnsets.eggMoves ? { eggMoves: reduxLearnsets.eggMoves } : {}),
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

  if (useSyntheticForms) {
    hydrateSyntheticForms(index);
  }

  return index;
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
