import { parseDocumentation } from "@/lib/docs";
import {
  getCanonicalPokemonIndex,
  getLocalAbilityIndex,
  getLocalDexDataVersion,
  getLocalDexDocs,
  getLocalDexList,
  getLocalItemIndex,
  getLocalMoveIndex,
  getLocalPokemonIndex,
  getLocalSpeciesList,
} from "@/lib/localDex";
import { DEFAULT_GAME_ID, type GameId } from "@/lib/games";
import { packPokemonIndex } from "@/lib/learnsetPack";
import type { RemoteMove, RemotePokemon } from "@/lib/teamAnalysis";
import { getRunProgression, getWorldData } from "@/lib/worldData";

function stripPokemonDexNotes(entry: RemotePokemon): RemotePokemon {
  return entry;
}

function normalizeSpeciesKey(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.:]/g, "")
    .replace(/\s+/g, "-");
}

function estimateJsonBytes(value: unknown) {
  return Buffer.byteLength(JSON.stringify(value), "utf8");
}

function logDexServerPerf(
  label: string,
  timings: Record<string, number>,
  payload: unknown,
  counts: Record<string, number>,
) {
  console.info(`[perf:server:${label}]`, {
    timings,
    counts,
    payloadBytes: estimateJsonBytes(payload),
  });
}

const packedIndexCache = new WeakMap<object, ReturnType<typeof packPokemonIndex<Record<string, RemotePokemon>>>>();

/**
 * Índice del builder sin learnsets + learnsets empaquetados (ver lib/learnsetPack).
 * Se calcula una vez por índice cargado, no por request.
 */
function getPackedPokemonIndex(game: GameId) {
  const source = getLocalPokemonIndex(game) as Record<string, RemotePokemon>;
  let packed = packedIndexCache.get(source);
  if (!packed) {
    const stripped = Object.fromEntries(
      Object.entries(source).map(([key, entry]) => [key, stripPokemonDexNotes(entry)]),
    ) as Record<string, RemotePokemon>;
    packed = packPokemonIndex(stripped);
    packedIndexCache.set(source, packed);
  }
  return { pokemonIndex: packed.pokemonIndex as Record<string, RemotePokemon>, learnsetPack: packed.learnsetPack };
}

type VersionedCache<T> = Map<GameId, { version: string; data: T }>;

/** Cachea por juego y se recalcula si cambian los archivos de datos (p. ej. al regenerarlos en dev). */
function readVersioned<T>(store: VersionedCache<T>, game: GameId, build: () => T): T {
  const version = getLocalDexDataVersion(game);
  const cached = store.get(game);
  if (cached && cached.version === version) {
    return cached.data;
  }
  const data = build();
  store.set(game, { version, data });
  return data;
}

const builderPageDataCache: VersionedCache<ReturnType<typeof buildBuilderPageData>> = new Map();
const dexPageDataCache: VersionedCache<ReturnType<typeof buildDexPageData>> = new Map();

function buildBuilderPageData(game: GameId) {
  const docs = parseDocumentation(game) as ReturnType<typeof parseDocumentation> & {
    worldData: ReturnType<typeof getWorldData>;
  };
  docs.worldData = getWorldData(game);

  const speciesCatalog = getLocalSpeciesList(game);
  const moveIndex = getLocalMoveIndex(game) as Record<string, RemoteMove>;
  // El cliente del builder no usa los learnsets canónicos (usa los del índice del juego):
  // se omiten para no duplicar varios MB en el HTML.
  const canonicalPokemonIndex = Object.fromEntries(
    Object.entries(getCanonicalPokemonIndex(game) as Record<string, RemotePokemon>).map(([key, entry]) => {
      const { learnsets: _learnsets, ...rest } = stripPokemonDexNotes(entry) as RemotePokemon & {
        learnsets?: unknown;
      };
      return [key, rest];
    }),
  ) as Record<string, RemotePokemon>;
  const { pokemonIndex, learnsetPack } = getPackedPokemonIndex(game);
  const speciesOptions = speciesCatalog.map((entry) => entry.name);
  const abilityCatalog = Object.values(
    getLocalAbilityIndex(game) as Record<string, { name: string; effect?: string }>,
  ).sort((left, right) => left.name.localeCompare(right.name));
  const itemCatalog = Object.values(
    getLocalItemIndex(game) as Record<
      string,
      { name: string; category?: string; effect?: string; sprite?: string | null }
    >,
  ).sort((left, right) => left.name.localeCompare(right.name));
  const reduxBySpecies = Object.fromEntries(
    getLocalDexList(game).flatMap((entry) => {
      const value = {
        hasTypeChanges: entry.hasTypeChanges,
        hasAbilityChanges: entry.hasAbilityChanges,
        hasStatChanges: entry.hasStatChanges,
      };

      return [
        [normalizeSpeciesKey(entry.name), value],
        [normalizeSpeciesKey(entry.slug), value],
      ];
    }),
  ) as Record<
    string,
    {
      hasTypeChanges: boolean;
      hasAbilityChanges: boolean;
      hasStatChanges: boolean;
    }
  >;

  return {
    game,
    learnsetPack,
    progression: getRunProgression(game),
    docs,
    speciesOptions,
    speciesCatalog,
    moveIndex,
    canonicalPokemonIndex,
    pokemonIndex,
    abilityCatalog,
    itemCatalog,
    reduxBySpecies,
  };
}

export function getBuilderPageData(game: GameId = DEFAULT_GAME_ID) {
  return readVersioned(builderPageDataCache, game, () => buildBuilderPageData(game));
}

function buildDexPageData(game: GameId) {
  const dexDocs = getLocalDexDocs(game);
  const docs = {
    moveReplacements: [],
    moveTypeChanges: [],
    moveTypeOverrides: [],
    moveDetails: [],
    typeChanges: [],
    itemLocations: dexDocs.itemLocations,
    itemShops: dexDocs.itemShops ?? [],
    itemHighlights: [],
    gifts: dexDocs.gifts,
    trades: dexDocs.trades,
    wildAreas: dexDocs.wildAreas,
    pokemonProfiles: [],
    evolutionChanges: [],
  };
  const speciesCatalog = getLocalSpeciesList(game);
  const moveIndex = getLocalMoveIndex(game) as Record<string, RemoteMove>;
  const canonicalPokemonIndex = Object.fromEntries(
    Object.entries(getCanonicalPokemonIndex(game) as Record<string, RemotePokemon>).map(([key, entry]) => [
      key,
      stripPokemonDexNotes(entry),
    ]),
  ) as Record<string, RemotePokemon>;
  const pokemonIndex = Object.fromEntries(
    Object.entries(getLocalPokemonIndex(game) as Record<string, RemotePokemon>).map(([key, entry]) => [
      key,
      stripPokemonDexNotes(entry),
    ]),
  ) as Record<string, RemotePokemon>;
  const speciesOptions = speciesCatalog.map((entry) => entry.name);
  const abilityCatalog = Object.values(
    getLocalAbilityIndex(game) as Record<string, { name: string; effect?: string }>,
  ).sort((left, right) => left.name.localeCompare(right.name));
  const itemCatalog = Object.values(
    getLocalItemIndex(game) as Record<
      string,
      { name: string; category?: string; effect?: string; sprite?: string | null }
    >,
  ).sort((left, right) => left.name.localeCompare(right.name));
  const reduxBySpecies = Object.fromEntries(
    getLocalDexList(game).flatMap((entry) => {
      const value = {
        hasTypeChanges: entry.hasTypeChanges,
        hasAbilityChanges: entry.hasAbilityChanges,
        hasStatChanges: entry.hasStatChanges,
      };

      return [
        [normalizeSpeciesKey(entry.name), value],
        [normalizeSpeciesKey(entry.slug), value],
      ];
    }),
  ) as Record<
    string,
    {
      hasTypeChanges: boolean;
      hasAbilityChanges: boolean;
      hasStatChanges: boolean;
    }
  >;

  return {
    game,
    docs,
    speciesOptions,
    speciesCatalog,
    moveIndex,
    canonicalPokemonIndex,
    pokemonIndex,
    abilityCatalog,
    itemCatalog,
    reduxBySpecies,
  };
}

export function getDexPageData(game: GameId = DEFAULT_GAME_ID) {
  return readVersioned(dexPageDataCache, game, () => buildDexPageData(game));
}

export function getDexListPageData(perfDebug = false, game: GameId = DEFAULT_GAME_ID) {
  const timings: Record<string, number> = {};
  const mark = (name: string) => {
    if (!perfDebug) {
      return () => {};
    }

    const startedAt = performance.now();
    return () => {
      timings[name] = Number((performance.now() - startedAt).toFixed(2));
    };
  };

  const stopDexDocs = mark("getLocalDexDocs");
  const dexDocs = getLocalDexDocs(game);
  stopDexDocs();
  const docs = {
    moveReplacements: [],
    moveTypeChanges: [],
    moveTypeOverrides: [],
    moveDetails: [],
    typeChanges: [],
    itemLocations: dexDocs.itemLocations,
    itemShops: dexDocs.itemShops ?? [],
    itemHighlights: [],
    gifts: dexDocs.gifts,
    trades: dexDocs.trades,
    wildAreas: dexDocs.wildAreas,
    pokemonProfiles: [],
    evolutionChanges: [],
  };
  const stopDexList = mark("getLocalDexList");
  const pokemonList = getLocalDexList(game);
  stopDexList();

  const payload = {
    game,
    docs,
    pokemonList,
  };

  if (perfDebug) {
    logDexServerPerf("dex-list", timings, payload, {
      pokemonList: pokemonList.length,
      wildAreas: docs.wildAreas.length,
      gifts: docs.gifts.length,
      trades: docs.trades.length,
      itemLocations: docs.itemLocations.length,
    });
  }

  return payload;
}
