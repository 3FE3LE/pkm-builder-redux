const FORM_FAMILIES = {
  Deoxys: [
    "Deoxys",
    "Deoxys-Attack",
    "Deoxys-Defense",
    "Deoxys-Speed",
  ],
  Wormadam: [
    "Wormadam",
    "Wormadam-Sandy",
    "Wormadam-Trash",
  ],
  Shaymin: [
    "Shaymin",
    "Shaymin-Sky",
  ],
  Giratina: [
    "Giratina",
    "Giratina-Origin",
  ],
  Rotom: [
    "Rotom",
    "Rotom-Heat",
    "Rotom-Wash",
    "Rotom-Frost",
    "Rotom-Fan",
    "Rotom-Mow",
  ],
  Darmanitan: [
    "Darmanitan",
    "Darmanitan-Zen",
  ],
  Basculin: [
    "Basculin",
    "Basculin-Blue-Striped",
  ],
  Meloetta: [
    "Meloetta",
    "Meloetta-Pirouette",
  ],
  Tornadus: [
    "Tornadus",
    "Tornadus-Therian",
  ],
  Thundurus: [
    "Thundurus",
    "Thundurus-Therian",
  ],
  Landorus: [
    "Landorus",
    "Landorus-Therian",
  ],
  Kyurem: [
    "Kyurem",
    "Kyurem-Black",
    "Kyurem-White",
  ],
  Keldeo: [
    "Keldeo",
    "Keldeo-Resolute",
  ],
  Castform: [
    "Castform",
    "Castform-Sunny",
    "Castform-Rainy",
    "Castform-Snowy",
  ],
} as const satisfies Record<string, string[]>;

const FORM_TO_BASE = Object.fromEntries(
  Object.entries(FORM_FAMILIES).flatMap(([base, forms]) =>
    forms.map((form) => [form, base] as const),
  ),
) as Record<string, string>;

type FormIndexEntry = { name?: string; baseSpecies?: string | null; tag?: string | null };
type FormIndex = Record<string, unknown>;

const formGroupsCache = new WeakMap<FormIndex, Map<string, string[]>>();

function normalizeFormKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.:]/g, "")
    .replace(/\s+/g, "-");
}

/** Agrupa las formas de un índice moderno (BB2) por su especie base. */
function getFormGroups(pokemonIndex: FormIndex) {
  const cached = formGroupsCache.get(pokemonIndex);
  if (cached) {
    return cached;
  }
  const groups = new Map<string, string[]>();
  for (const value of Object.values(pokemonIndex)) {
    const entry = value as FormIndexEntry | undefined;
    if (!entry?.name) {
      continue;
    }
    const base = entry.baseSpecies || entry.name;
    const list = groups.get(base) ?? [];
    if (!list.includes(entry.name)) {
      if (entry.name === base) {
        list.unshift(entry.name);
      } else {
        list.push(entry.name);
      }
    }
    groups.set(base, list);
  }
  formGroupsCache.set(pokemonIndex, groups);
  return groups;
}

function hasModernForms(pokemonIndex?: FormIndex | null): pokemonIndex is FormIndex {
  if (!pokemonIndex) {
    return false;
  }
  for (const value of Object.values(pokemonIndex)) {
    if ((value as FormIndexEntry | undefined)?.baseSpecies) {
      return true;
    }
  }
  return false;
}

/**
 * Especie base de una forma. Con un índice moderno (que trae `baseSpecies`)
 * se usa la data; si no, la tabla escrita a mano de Redux.
 */
export function getBaseSpeciesName(species: string, pokemonIndex?: FormIndex | null) {
  const entry = pokemonIndex?.[normalizeFormKey(species)] as FormIndexEntry | undefined;
  if (entry?.baseSpecies) {
    return entry.baseSpecies;
  }
  return FORM_TO_BASE[species] ?? species;
}

export function getAvailableFormsForSpecies(species: string, pokemonIndex?: FormIndex | null) {
  if (hasModernForms(pokemonIndex)) {
    const base = getBaseSpeciesName(species, pokemonIndex);
    const forms = getFormGroups(pokemonIndex).get(base);
    if (forms?.length) {
      return [...forms];
    }
  }
  const base = getBaseSpeciesName(species);
  return [...(FORM_FAMILIES[base as keyof typeof FORM_FAMILIES] ?? [base])];
}
