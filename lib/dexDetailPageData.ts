import { cache } from "react";

import {
  buildDexStateQuery,
  isDexPokemonMode,
  matchesDexMode,
  matchesTypeSlotFilters,
} from "@/components/team/screens/dex/utils";
import { getDexPageData } from "@/lib/builderPageData";
import { extractEncounterSpecies, extractGiftSpecies } from "@/lib/domain/sourceData";
import { buildSpriteUrls, normalizeName } from "@/lib/domain/names";
import { getAvailableFormsForSpecies, getBaseSpeciesName } from "@/lib/forms";
import { DEFAULT_GAME_ID, type GameId } from "@/lib/games";

type SearchParamsInput = Record<string, string | string[] | undefined>;

type DexSpeciesEntry = ReturnType<typeof getDexPageData>["speciesCatalog"][number];
type DexPokemonEntry = NonNullable<ReturnType<typeof getDexPageData>["pokemonIndex"][string]>;
const dexDetailContexts = new Map<GameId, ReturnType<typeof buildDexDetailContext>>();

function getDexDetailContext(game: GameId) {
  let context = dexDetailContexts.get(game);
  if (!context) {
    context = buildDexDetailContext(game);
    dexDetailContexts.set(game, context);
  }
  return context;
}

function buildDexDetailContext(game: GameId) {
  const DEX_PAGE_DATA = getDexPageData(game);
  const DEX_SPECIES_LOOKUP = getSpeciesLookup(DEX_PAGE_DATA.speciesCatalog);
  const DEX_ACQUISITIONS = buildDexAcquisitions(
    DEX_PAGE_DATA.docs.wildAreas,
    DEX_PAGE_DATA.docs.gifts,
    DEX_PAGE_DATA.docs.trades,
    DEX_SPECIES_LOOKUP.names,
  );
  const DEX_FORMS_BY_SLUG = new Map(
    DEX_PAGE_DATA.speciesCatalog.map((species) => [
      species.slug,
      buildForms(DEX_PAGE_DATA.pokemonIndex, species),
    ]),
  );
  const DEX_EVOLUTIONS_BY_SLUG = new Map(
    DEX_PAGE_DATA.speciesCatalog.map((species) => [
      species.slug,
      buildEvolutionChains(DEX_PAGE_DATA.speciesCatalog, DEX_PAGE_DATA.pokemonIndex, species.slug),
    ]),
  );
  const DEX_DETAIL_BASE_BY_SLUG = new Map(
    DEX_PAGE_DATA.speciesCatalog.map((species) => {
      const normalizedSpeciesName = normalizeName(species.name);
      const pokemon =
        DEX_PAGE_DATA.pokemonIndex[species.slug] ??
        DEX_PAGE_DATA.pokemonIndex[normalizedSpeciesName];
      const canonicalPokemon =
        DEX_PAGE_DATA.canonicalPokemonIndex[species.slug] ??
        DEX_PAGE_DATA.canonicalPokemonIndex[normalizedSpeciesName];
      const sprites = buildSpriteUrls(species.name, species.dex);

      return [
        species.slug,
        {
          pokemon: {
            dex: species.dex,
            name: species.name,
            slug: species.slug,
            types: species.types ?? [],
            spriteUrl: sprites.spriteUrl,
            animatedSpriteUrl: sprites.animatedSpriteUrl,
            stats: pokemon?.stats,
            generation: pokemon?.generation,
            category: pokemon?.category,
            height: pokemon?.height,
            weight: pokemon?.weight,
            flavorText: pokemon?.flavorText ?? undefined,
            canonicalStats: canonicalPokemon?.stats,
            abilities: pokemon?.abilities ?? [],
            nextEvolutions: pokemon?.nextEvolutions ?? [],
            evolutionDetails: pokemon?.evolutionDetails ?? [],
            learnsets: pokemon?.learnsets,
          },
          forms: DEX_FORMS_BY_SLUG.get(species.slug) ?? [],
          evolutions: DEX_EVOLUTIONS_BY_SLUG.get(species.slug) ?? [],
          wildEncounters: DEX_ACQUISITIONS.wildBySpecies.get(normalizedSpeciesName) ?? [],
          gifts: DEX_ACQUISITIONS.giftsBySpecies.get(normalizedSpeciesName) ?? [],
          trades: DEX_ACQUISITIONS.tradesBySpecies.get(normalizedSpeciesName) ?? [],
          moveDetailsByName: buildMoveDetailsByName(DEX_PAGE_DATA.moveIndex, pokemon?.learnsets),
        },
      ] as const;
    }),
  );

  const DEX_FORM_DETAIL_BY_SLUG = new Map<string, DexFormDetail | null>();

  /**
   * Ficha de una forma alternativa (p. ej. Pikachu-Cosplay, Rotom-Wash): usa los datos
   * propios de la forma (tipos, stats, habilidades, movimientos) y comparte con la especie
   * base la navegación, la evolución y la obtención.
   */
  function getFormDetail(slug: string): DexFormDetail | null {
    if (DEX_FORM_DETAIL_BY_SLUG.has(slug)) {
      return DEX_FORM_DETAIL_BY_SLUG.get(slug) ?? null;
    }
    const formPokemon = DEX_PAGE_DATA.pokemonIndex[slug] as
      | (DexPokemonEntry & { dex?: number; slug?: string; name?: string })
      | undefined;
    const formName = formPokemon?.name;
    const baseName = formName ? getBaseSpeciesName(formName, DEX_PAGE_DATA.pokemonIndex) : null;
    const species =
      baseName && normalizeName(baseName) !== slug
        ? DEX_SPECIES_LOOKUP.byNormalizedName.get(normalizeName(baseName)) ?? null
        : null;
    const baseDetail = species ? DEX_DETAIL_BASE_BY_SLUG.get(species.slug) : undefined;
    if (!formPokemon || !formName || !species || !baseDetail) {
      DEX_FORM_DETAIL_BY_SLUG.set(slug, null);
      return null;
    }
    const canonicalPokemon = DEX_PAGE_DATA.canonicalPokemonIndex[slug];
    const sprites = buildSpriteUrls(formName, formPokemon.dex ?? species.dex);
    const formSlug = formPokemon.slug ?? slug;
    const detail: DexFormDetail = {
      species,
      base: {
        ...baseDetail,
        pokemon: {
          dex: formPokemon.dex ?? species.dex,
          name: formName,
          slug: formSlug,
          types: formPokemon.types ?? [],
          spriteUrl: sprites.spriteUrl,
          animatedSpriteUrl: sprites.animatedSpriteUrl,
          stats: formPokemon.stats,
          generation: formPokemon.generation ?? baseDetail.pokemon.generation,
          category: formPokemon.category ?? baseDetail.pokemon.category,
          height: formPokemon.height,
          weight: formPokemon.weight,
          flavorText: formPokemon.flavorText ?? baseDetail.pokemon.flavorText,
          canonicalStats: canonicalPokemon?.stats,
          abilities: formPokemon.abilities ?? [],
          nextEvolutions: formPokemon.nextEvolutions ?? [],
          evolutionDetails: formPokemon.evolutionDetails ?? [],
          learnsets: formPokemon.learnsets,
        },
        forms: baseDetail.forms.map((form) => ({ ...form, current: form.slug === formSlug })),
        moveDetailsByName: buildMoveDetailsByName(DEX_PAGE_DATA.moveIndex, formPokemon.learnsets),
      },
    };
    DEX_FORM_DETAIL_BY_SLUG.set(slug, detail);
    return detail;
  }

  return { DEX_PAGE_DATA, DEX_SPECIES_LOOKUP, DEX_DETAIL_BASE_BY_SLUG, getFormDetail };
}

type DexSpeciesLookupEntry = ReturnType<typeof getSpeciesLookup>["bySlug"] extends Map<string, infer V> ? V : never;
type DexBaseDetail = {
  pokemon: DexDetailPageData["pokemon"];
  forms: DexDetailPageData["forms"];
  evolutions: DexDetailPageData["evolutions"];
  wildEncounters: DexDetailPageData["wildEncounters"];
  gifts: DexDetailPageData["gifts"];
  trades: DexDetailPageData["trades"];
  moveDetailsByName: DexDetailPageData["moveDetailsByName"];
};
type DexFormDetail = { species: DexSpeciesLookupEntry; base: DexBaseDetail };

export type DexDetailPageData = {
  game: GameId;
  pokemon: {
    dex: number;
    name: string;
    slug: string;
    types: string[];
    spriteUrl?: string;
    animatedSpriteUrl?: string;
    stats?: DexPokemonEntry["stats"];
    generation?: DexPokemonEntry["generation"];
    category?: DexPokemonEntry["category"];
    height?: DexPokemonEntry["height"];
    weight?: DexPokemonEntry["weight"];
    flavorText?: DexPokemonEntry["flavorText"];
    canonicalStats?: DexPokemonEntry["stats"];
    abilities: string[];
    nextEvolutions: string[];
    evolutionDetails: NonNullable<DexPokemonEntry["evolutionDetails"]>;
    learnsets?: DexPokemonEntry["learnsets"];
  };
  previousSpecies: { name: string; slug: string } | null;
  nextSpecies: { name: string; slug: string } | null;
  closeHref: string;
  dexQuery: string;
  forms: Array<{
    isBase?: boolean;
    current?: boolean;
    name: string;
    slug: string;
    types: string[];
    spriteUrl?: string;
    animatedSpriteUrl?: string;
    abilities: string[];
    stats?: DexPokemonEntry["stats"];
  }>;
  evolutions: Array<
    Array<{
      name: string;
      slug: string;
      spriteUrl?: string;
      animatedSpriteUrl?: string;
      summaryFromPrevious?: string;
      current?: boolean;
    }>
  >;
  wildEncounters: { area: string; method: string }[];
  gifts: { location: string; level: string }[];
  trades: { location: string; requested: string }[];
  moveDetailsByName: Record<string, ReturnType<typeof getDexPageData>["moveIndex"][string]>;
};

export function getDexPokemonDetailPageData(
  slug: string,
  searchParams: SearchParamsInput = {},
  game: GameId = DEFAULT_GAME_ID,
): DexDetailPageData | null {
  return getDexPokemonDetailPageDataCached(slug, serializeSearchParams(searchParams), game);
}

export function getDexSpeciesRouteEntry(slug: string, game: GameId = DEFAULT_GAME_ID) {
  const { DEX_SPECIES_LOOKUP, getFormDetail } = getDexDetailContext(game);
  const resolvedSlug = normalizeValue(slug);
  const species =
    DEX_SPECIES_LOOKUP.bySlug.get(resolvedSlug) ?? DEX_SPECIES_LOOKUP.byNormalizedName.get(resolvedSlug);
  if (species) {
    return species;
  }
  const form = getFormDetail(resolvedSlug);
  return form ? { ...form.species, name: form.base.pokemon.name, slug: form.base.pokemon.slug } : null;
}

const getDexPokemonDetailPageDataCached = cache(
  (slug: string, serializedSearchParams: string, game: GameId): DexDetailPageData | null => {
    const { DEX_SPECIES_LOOKUP, DEX_DETAIL_BASE_BY_SLUG, getFormDetail } = getDexDetailContext(game);
    const searchParams = deserializeSearchParams(serializedSearchParams);
    const resolvedSlug = normalizeValue(slug);
    const directSpecies =
      DEX_SPECIES_LOOKUP.bySlug.get(resolvedSlug) ??
      DEX_SPECIES_LOOKUP.byNormalizedName.get(resolvedSlug);
    const formDetail = directSpecies ? null : getFormDetail(resolvedSlug);
    const species = directSpecies ?? formDetail?.species;

    if (!species) {
      return null;
    }

    const dexMode = getDexMode(searchParams.dexMode);
    const typeChangesOnly = normalizeValue(searchParams.typeChanges) === "1";
    const statChangesOnly = normalizeValue(searchParams.statChanges) === "1";
    const abilityChangesOnly = normalizeValue(searchParams.abilityChanges) === "1";
    const primaryTypeFilter = normalizeValue(searchParams.type1);
    const secondaryTypeFilter = normalizeValue(searchParams.type2);
    const orderedSpecies = getFilteredOrderedSpecies(
      game,
      dexMode,
      typeChangesOnly,
      statChangesOnly,
      abilityChangesOnly,
      primaryTypeFilter,
      secondaryTypeFilter,
    );

    const currentIndex = orderedSpecies.findIndex((entry) => entry.slug === species.slug);
    const previousSpecies = currentIndex > 0 ? toNavEntry(orderedSpecies[currentIndex - 1]) : null;
    const nextSpecies =
      currentIndex >= 0 && currentIndex < orderedSpecies.length - 1
        ? toNavEntry(orderedSpecies[currentIndex + 1])
        : null;
    const speciesDetail = DEX_DETAIL_BASE_BY_SLUG.get(species.slug);
    const baseDetail = formDetail
      ? formDetail.base
      : speciesDetail
        ? {
            ...speciesDetail,
            forms: speciesDetail.forms.map((form) => ({ ...form, current: form.slug === species.slug })),
          }
        : null;
    if (!baseDetail) {
      return null;
    }
    const dexQuery = buildDexStateQuery({
      tab: normalizeTab(searchParams.tab),
      query: normalizeValue(searchParams.q) || undefined,
      pokemonMode: dexMode,
      typeChangesOnly,
      statChangesOnly,
      abilityChangesOnly,
      primaryTypeFilter: normalizeValue(searchParams.type1) || undefined,
      secondaryTypeFilter: normalizeValue(searchParams.type2) || undefined,
    });

    return {
      game,
      pokemon: baseDetail.pokemon,
      previousSpecies,
      nextSpecies,
      closeHref: `/team/dex${dexQuery}#dex-entry-${species.slug}`,
      dexQuery,
      forms: baseDetail.forms,
      evolutions: baseDetail.evolutions,
      wildEncounters: baseDetail.wildEncounters,
      gifts: baseDetail.gifts,
      trades: baseDetail.trades,
      moveDetailsByName: baseDetail.moveDetailsByName,
    };
  },
);

const getFilteredOrderedSpecies = cache(
  (
    game: GameId,
    dexMode: string,
    typeChangesOnly: boolean,
    statChangesOnly: boolean,
    abilityChangesOnly: boolean,
    primaryTypeFilter: string,
    secondaryTypeFilter: string,
  ) => {
    const { DEX_PAGE_DATA } = getDexDetailContext(game);
    return DEX_PAGE_DATA.speciesCatalog
      .filter((entry) => {
        const normalizedName = normalizeName(entry.name);
        const canonicalPokemon =
          DEX_PAGE_DATA.canonicalPokemonIndex[entry.slug] ??
          DEX_PAGE_DATA.canonicalPokemonIndex[normalizedName];
        const currentPokemon =
          DEX_PAGE_DATA.pokemonIndex[entry.slug] ??
          DEX_PAGE_DATA.pokemonIndex[normalizedName];
        const hasTypeChanges = !sameStringList(entry.types ?? [], canonicalPokemon?.types ?? []);
        const hasStatChanges = !sameStats(currentPokemon?.stats, canonicalPokemon?.stats);
        const hasAbilityChanges = !sameStringList(currentPokemon?.abilities ?? [], canonicalPokemon?.abilities ?? []);

        if (!matchesDexMode(entry.dex, dexMode as ReturnType<typeof getDexMode>)) return false;
        if (typeChangesOnly && !hasTypeChanges) return false;
        if (statChangesOnly && !hasStatChanges) return false;
        if (abilityChangesOnly && !hasAbilityChanges) return false;
        return matchesTypeSlotFilters(entry.types, primaryTypeFilter, secondaryTypeFilter);
      })
      .sort((left, right) => left.dex - right.dex || left.name.localeCompare(right.name));
  },
);

function getDexMode(rawValue?: string | string[]) {
  const value = normalizeValue(rawValue);
  if (isDexPokemonMode(value) && value !== "national") {
    return value;
  }
  return "national";
}

function normalizeTab(rawValue?: string | string[]) {
  const value = normalizeValue(rawValue);
  if (value === "moves" || value === "abilities" || value === "items") {
    return value;
  }
  return "pokemon";
}

function normalizeValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function getSpeciesLookup(speciesCatalog: DexSpeciesEntry[]) {
  return {
    bySlug: new Map(speciesCatalog.map((entry) => [entry.slug, entry])),
    byNormalizedName: new Map(speciesCatalog.map((entry) => [normalizeName(entry.name), entry])),
    names: speciesCatalog.map((entry) => entry.name),
  };
}

function buildDexAcquisitions(
  wildAreas: ReturnType<typeof getDexPageData>["docs"]["wildAreas"],
  gifts: ReturnType<typeof getDexPageData>["docs"]["gifts"],
  trades: ReturnType<typeof getDexPageData>["docs"]["trades"],
  pokemonNames: string[],
) {
  const wildBySpecies = new Map<string, { area: string; method: string }[]>();
  const giftsBySpecies = new Map<string, { location: string; level: string }[]>();
  const tradesBySpecies = new Map<string, { location: string; requested: string }[]>();

  wildAreas.forEach((area) => {
    area.methods.forEach((method) => {
      method.encounters.forEach((encounter) => {
        extractEncounterSpecies(encounter.species, pokemonNames).forEach((name) => {
          const key = normalizeName(name);
          wildBySpecies.set(key, [...(wildBySpecies.get(key) ?? []), { area: area.area, method: method.method }]);
        });
      });
    });
  });

  gifts.forEach((gift) => {
    extractGiftSpecies(gift.name, gift.notes ?? [], pokemonNames).forEach((name) => {
      const key = normalizeName(name);
      giftsBySpecies.set(key, [...(giftsBySpecies.get(key) ?? []), { location: gift.location, level: gift.level }]);
    });
  });

  trades.forEach((trade) => {
    const key = normalizeName(trade.received);
    tradesBySpecies.set(key, [...(tradesBySpecies.get(key) ?? []), { location: trade.location, requested: trade.requested }]);
  });

  return { wildBySpecies, giftsBySpecies, tradesBySpecies };
}

function serializeSearchParams(searchParams: SearchParamsInput) {
  return JSON.stringify(
    Object.entries(searchParams)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => [key, Array.isArray(value) ? value[0] ?? "" : value ?? ""]),
  );
}

function deserializeSearchParams(serializedSearchParams: string) {
  return Object.fromEntries(JSON.parse(serializedSearchParams) as Array<[string, string]>) as SearchParamsInput;
}

function toNavEntry(species?: DexSpeciesEntry) {
  return species ? { name: species.name, slug: species.slug } : null;
}

function buildMoveDetailsByName(
  moveIndex: ReturnType<typeof getDexPageData>["moveIndex"],
  learnsets?: DexPokemonEntry["learnsets"],
) {
  const names = new Set<string>();
  learnsets?.levelUp?.forEach((entry) => names.add(normalizeName(entry.move)));
  learnsets?.machines?.forEach((entry) => names.add(normalizeName(entry.move)));

  return Array.from(names).reduce<Record<string, ReturnType<typeof getDexPageData>["moveIndex"][string]>>((accumulator, key) => {
    const move = moveIndex[key];
    if (move) {
      accumulator[key] = move;
    }
    return accumulator;
  }, {});
}

function buildForms(
  pokemonIndex: ReturnType<typeof getDexPageData>["pokemonIndex"],
  species: DexSpeciesEntry,
) {
  return getAvailableFormsForSpecies(species.name, pokemonIndex)
    .map((formName) => {
      const formKey = normalizeName(formName);
      const formPokemon = pokemonIndex[formKey] as
        | (DexPokemonEntry & { dex?: number; slug?: string })
        | undefined;
      if (!formPokemon) {
        return null;
      }

      const formSprites = buildSpriteUrls(formName, formPokemon.dex ?? species.dex);
      const resolvedName = formPokemon.name ?? formName;
      return {
        name: resolvedName,
        isBase: getBaseSpeciesName(resolvedName, pokemonIndex) === resolvedName,
        slug: formPokemon.slug ?? formKey,
        types: formPokemon.types ?? [],
        spriteUrl: formSprites.spriteUrl,
        animatedSpriteUrl: formSprites.animatedSpriteUrl,
        abilities: formPokemon.abilities ?? [],
        stats: formPokemon.stats,
      };
    })
    .filter((form): form is NonNullable<typeof form> => Boolean(form));
}

function buildEvolutionChains(
  speciesCatalog: DexSpeciesEntry[],
  pokemonIndex: ReturnType<typeof getDexPageData>["pokemonIndex"],
  currentSlug: string,
) {
  const entriesBySlug = new Map(speciesCatalog.map((entry) => [entry.slug, entry]));
  const entriesByName = new Map(speciesCatalog.map((entry) => [normalizeName(entry.name), entry]));
  const nextBySlug = new Map<string, string[]>();
  const prevBySlug = new Map<string, string[]>();
  const detailByEdge = new Map<string, NonNullable<DexPokemonEntry["evolutionDetails"]>[number] | undefined>();

  speciesCatalog.forEach((entry) => {
    const pokemon = pokemonIndex[entry.slug] ?? pokemonIndex[normalizeName(entry.name)];
    const next = (pokemon?.nextEvolutions ?? [])
      .map((targetName) => entriesByName.get(normalizeName(targetName))?.slug)
      .filter((value): value is string => Boolean(value));

    nextBySlug.set(entry.slug, next);
    next.forEach((targetSlug) => {
      prevBySlug.set(targetSlug, [...(prevBySlug.get(targetSlug) ?? []), entry.slug]);
      detailByEdge.set(
        `${entry.slug}->${targetSlug}`,
        pokemon?.evolutionDetails?.find((detail) => normalizeName(detail.target) === normalizeName(entriesBySlug.get(targetSlug)?.name ?? targetSlug)),
      );
    });
  });

  const component = new Set<string>();
  const queue = [currentSlug];
  while (queue.length) {
    const slug = queue.shift();
    if (!slug || component.has(slug)) {
      continue;
    }
    component.add(slug);
    [...(nextBySlug.get(slug) ?? []), ...(prevBySlug.get(slug) ?? [])].forEach((neighbor) => {
      if (!component.has(neighbor)) {
        queue.push(neighbor);
      }
    });
  }

  const roots = [...component].filter((slug) => (prevBySlug.get(slug) ?? []).every((parent) => !component.has(parent)));
  const chains: DexDetailPageData["evolutions"] = [];

  const buildNode = (slug: string, summaryFromPrevious?: string) => {
    const entry = entriesBySlug.get(slug);
    if (!entry) return null;
    const sprites = buildSpriteUrls(entry.name, entry.dex);
    return {
      name: entry.name,
      slug: entry.slug,
      spriteUrl: sprites.spriteUrl,
      animatedSpriteUrl: sprites.animatedSpriteUrl,
      summaryFromPrevious,
      current: entry.slug === currentSlug,
    };
  };

  const visit = (slug: string, path: NonNullable<ReturnType<typeof buildNode>>[]) => {
    const children = (nextBySlug.get(slug) ?? []).filter((child) => component.has(child));
    if (!children.length) {
      chains.push(path);
      return;
    }

    children.forEach((child) => {
      const node = buildNode(child, summarizeEvolution(detailByEdge.get(`${slug}->${child}`)));
      if (node) {
        visit(child, [...path, node]);
      }
    });
  };

  roots.forEach((root) => {
    const node = buildNode(root);
    if (node) {
      visit(root, [node]);
    }
  });

  return chains.filter((chain) => chain.some((node) => node.current));
}

function summarizeEvolution(
  detail:
    | {
        minLevel?: number | null;
        item?: string | null;
        heldItem?: string | null;
        knownMove?: string | null;
        knownMoveType?: string | null;
        timeOfDay?: string | null;
        location?: string | null;
        trigger?: string | null;
      }
    | undefined,
) {
  if (!detail) {
    return "Metodo no detallado en la data local.";
  }

  const parts = [
    detail.minLevel ? `Lv ${detail.minLevel}` : null,
    detail.trigger,
    detail.item ? `Usa ${detail.item}` : null,
    detail.heldItem ? `Con ${detail.heldItem}` : null,
    detail.knownMove ? `Sabiendo ${detail.knownMove}` : null,
    detail.knownMoveType ? `Movimiento ${detail.knownMoveType}` : null,
    detail.timeOfDay ? `Tiempo ${detail.timeOfDay}` : null,
    detail.location ? `En ${detail.location}` : null,
  ].filter(Boolean);

  return parts.length ? parts.join(" · ") : "Metodo no detallado en la data local.";
}

function sameStringList(left: string[] = [], right: string[] = []) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => normalizeName(value) === normalizeName(right[index] ?? ""));
}

function sameStats(
  left?:
    | { hp: number; atk: number; def: number; spa: number; spd: number; spe: number; bst: number }
    | undefined,
  right?:
    | { hp: number; atk: number; def: number; spa: number; spd: number; spe: number; bst: number }
    | undefined,
) {
  if (!left || !right) {
    return left === right;
  }

  return (
    left.hp === right.hp &&
    left.atk === right.atk &&
    left.def === right.def &&
    left.spa === right.spa &&
    left.spd === right.spd &&
    left.spe === right.spe &&
    left.bst === right.bst
  );
}
