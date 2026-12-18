import { getTypedSurfaceStyle } from "@/lib/ui/typeSurface";
import { normalizeName } from "@/lib/domain/names";

export const DEX_TABS = ["pokemon", "moves", "abilities", "items"] as const;
export const DEX_POKEMON_MODES = [
  "national",
  "gen1",
  "gen2",
  "gen3",
  "gen4",
  "gen5",
  "gen6",
  "gen7",
  "gen8",
  "gen9",
] as const;

export type DexTab = (typeof DEX_TABS)[number];
export type DexPokemonMode = (typeof DEX_POKEMON_MODES)[number];

export const DEX_MODE_LABELS: Record<DexPokemonMode, string> = {
  national: "Nacional",
  gen1: "Gen 1",
  gen2: "Gen 2",
  gen3: "Gen 3",
  gen4: "Gen 4",
  gen5: "Gen 5",
  gen6: "Gen 6",
  gen7: "Gen 7",
  gen8: "Gen 8",
  gen9: "Gen 9",
};

const GENERATION_DEX_RANGES: Record<Exclude<DexPokemonMode, "national">, [number, number]> = {
  gen1: [1, 151],
  gen2: [152, 251],
  gen3: [252, 386],
  gen4: [387, 493],
  gen5: [494, 649],
  gen6: [650, 721],
  gen7: [722, 809],
  gen8: [810, 905],
  gen9: [906, 1025],
};

/** Filtros de generación disponibles según el último número de la dex del juego. */
export function getDexModesForMaxDex(maxDex: number) {
  return DEX_POKEMON_MODES.filter(
    (mode) => mode === "national" || GENERATION_DEX_RANGES[mode][0] <= maxDex,
  );
}

export function isDexPokemonMode(value: string): value is DexPokemonMode {
  return (DEX_POKEMON_MODES as readonly string[]).includes(value);
}

export const DEX_MODE_SHORT_LABELS: Record<DexPokemonMode, string> = {
  national: "★",
  gen1: "I",
  gen2: "II",
  gen3: "III",
  gen4: "IV",
  gen5: "V",
  gen6: "VI",
  gen7: "VII",
  gen8: "VIII",
  gen9: "IX",
};

export const RESULT_LIMIT = 80;
export const INITIAL_RESULTS = 10;
export const RESULT_BATCH_SIZE = 10;
export const DEX_SCROLL_RESTORE_KEY = "dex-scroll-restore";

const SEARCH_PLACEHOLDERS: Record<DexTab, string> = {
  pokemon: "Buscar por nombre o número",
  moves: "Buscar movimiento",
  abilities: "Buscar habilidad",
  items: "Buscar objeto",
};

export function getSearchPlaceholder(tab: DexTab) {
  return SEARCH_PLACEHOLDERS[tab] ?? "Buscar";
}

export function matchesDexMode(dex: number, mode: DexPokemonMode) {
  if (mode === "national") {
    return true;
  }
  const [min, max] = GENERATION_DEX_RANGES[mode];
  return dex >= min && dex <= max;
}

export function matchesTypeSlotFilters(
  types: string[] | undefined,
  primaryTypeFilter: string,
  secondaryTypeFilter: string,
) {
  const normalizedTypes = types?.map((type) => normalizeName(type)) ?? [];

  if (primaryTypeFilter && secondaryTypeFilter) {
    return (
      normalizedTypes[0] === primaryTypeFilter &&
      normalizedTypes[1] === secondaryTypeFilter
    );
  }

  if (primaryTypeFilter) {
    return normalizedTypes.includes(primaryTypeFilter);
  }

  if (secondaryTypeFilter) {
    return normalizedTypes.includes(secondaryTypeFilter);
  }

  return true;
}

export function buildDexStateQuery({
  tab,
  query,
  pokemonMode,
  typeChangesOnly,
  statChangesOnly,
  abilityChangesOnly,
  addsNewTeamTypeOnly,
  allTypesNewToTeamOnly,
  primaryTypeFilter,
  secondaryTypeFilter,
}: {
  tab?: DexTab | null;
  query?: string | null;
  pokemonMode?: DexPokemonMode | null;
  typeChangesOnly?: boolean;
  statChangesOnly?: boolean;
  abilityChangesOnly?: boolean;
  addsNewTeamTypeOnly?: boolean;
  allTypesNewToTeamOnly?: boolean;
  primaryTypeFilter?: string | null;
  secondaryTypeFilter?: string | null;
}) {
  const params = new URLSearchParams();

  if (tab && tab !== "pokemon") {
    params.set("tab", tab);
  }
  if (query) {
    params.set("q", query);
  }
  if (pokemonMode && pokemonMode !== "national") {
    params.set("dexMode", pokemonMode);
  }
  if (typeChangesOnly) {
    params.set("typeChanges", "1");
  }
  if (statChangesOnly) {
    params.set("statChanges", "1");
  }
  if (abilityChangesOnly) {
    params.set("abilityChanges", "1");
  }
  if (addsNewTeamTypeOnly) {
    params.set("addsNewTeamType", "1");
  }
  if (allTypesNewToTeamOnly) {
    params.set("allTypesNewToTeam", "1");
  }
  if (primaryTypeFilter) {
    params.set("type1", primaryTypeFilter);
  }
  if (secondaryTypeFilter) {
    params.set("type2", secondaryTypeFilter);
  }

  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
}

export function getDexTransitionName(part: string, slug: string) {
  return `dex-${part}-${slug}`;
}

export function getDexAnchorId(slug: string) {
  return `dex-entry-${slug}`;
}

export function getDexSearchHref(tab: DexTab, query: string) {
  return `/team/dex?tab=${tab}&q=${encodeURIComponent(query)}`;
}

export function formatBstLabel(current?: number, baseline?: number) {
  if (typeof current !== "number") {
    return "BST -";
  }

  if (typeof baseline !== "number" || baseline === current) {
    return `BST ${current}`;
  }

  const delta = current - baseline;
  return `BST ${current} (${delta > 0 ? `+${delta}` : delta})`;
}

export function formatEvolutionSummary(summary: string) {
  return summary
    .replace(/ · /g, "\n")
    .replace(/Metodo no detallado en la data local\./g, "Sin detalle");
}

export function resolveDexMoveCardData(
  entry: { move: string },
  moveDetailsByName?: Map<
    string,
    {
      name: string;
      type: string;
      damageClass: string;
      power?: number | null;
      accuracy?: number | null;
      pp?: number | null;
      priority?: number | null;
      description?: string;
    }
  >,
) {
  const fallback = {
    name: entry.move,
    type: "Normal",
    damageClass: "status",
    description: "Sin descripcion registrada.",
  } as const;

  if (!moveDetailsByName) {
    return fallback;
  }

  return moveDetailsByName.get(normalizeName(entry.move)) ?? fallback;
}

export function dedupeStrings(values?: string[] | null) {
  return Array.from(new Set((values ?? []).filter(Boolean)));
}

export function getDexSpriteShellStyle(types: string[]) {
  return getTypedSurfaceStyle(types, {
    primaryGlowMix: 18,
    secondaryGlowMix: 16,
    primaryBodyMix: 12,
    secondaryBodyMix: 10,
  });
}

export function sanitizeAbilityList(abilities: string[] = []) {
  return abilities.filter((ability) => {
    const trimmed = ability.trim();
    return trimmed.length > 0 && trimmed !== "-";
  });
}
