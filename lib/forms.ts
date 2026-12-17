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

type FormIndexEntry = {
  name?: string;
  baseSpecies?: string | null;
  tag?: string | null;
  requiredItem?: string | null;
};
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

const modernFormsCache = new WeakMap<object, boolean>();

function hasModernForms(pokemonIndex?: FormIndex | null): pokemonIndex is FormIndex {
  if (!pokemonIndex) {
    return false;
  }
  const cached = modernFormsCache.get(pokemonIndex);
  if (cached !== undefined) {
    return cached;
  }
  let modern = false;
  for (const value of Object.values(pokemonIndex)) {
    if ((value as FormIndexEntry | undefined)?.baseSpecies) {
      modern = true;
      break;
    }
  }
  modernFormsCache.set(pokemonIndex, modern);
  return modern;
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

/** Objeto que activa la forma (mega stone, orbe, memoria…), si la forma lo requiere. */
export function getFormRequiredItem(species: string, pokemonIndex?: FormIndex | null) {
  const entry = pokemonIndex?.[normalizeFormKey(species)] as FormIndexEntry | undefined;
  return entry?.requiredItem || null;
}

/**
 * Mantiene forma y objeto coherentes: una forma que depende de un objeto
 * (megas, Gigamax de BB2, primigenias, memorias…) solo existe si lo lleva.
 * - Elegir esa forma equipa su objeto.
 * - Equipar el objeto cambia a su forma; quitarlo vuelve a la forma base.
 * - Volver a una forma sin requisito suelta el objeto de la otra forma.
 */
export function reconcileHeldItemForm<T extends { species: string; item: string }>(
  previous: T,
  next: T,
  pokemonIndex?: FormIndex | null,
): T {
  if (!hasModernForms(pokemonIndex) || !next.species) {
    return next;
  }
  const itemForms = getAvailableFormsForSpecies(next.species, pokemonIndex)
    .map((form) => ({ form, item: getFormRequiredItem(form, pokemonIndex) }))
    .filter((entry): entry is { form: string; item: string } => Boolean(entry.item));
  if (!itemForms.length) {
    return next;
  }

  const required = getFormRequiredItem(next.species, pokemonIndex);
  const sameFamily =
    previous.species && getBaseSpeciesName(previous.species, pokemonIndex) === getBaseSpeciesName(next.species, pokemonIndex);

  if (previous.species !== next.species && sameFamily) {
    if (required) {
      return next.item === required ? next : { ...next, item: required };
    }
    return itemForms.some((entry) => entry.item === next.item) ? { ...next, item: "" } : next;
  }

  if (previous.item !== next.item || previous.species !== next.species) {
    const target = itemForms.find((entry) => entry.item === next.item)?.form;
    if (target) {
      return target === next.species ? next : { ...next, species: target };
    }
    if (required) {
      return { ...next, species: getBaseSpeciesName(next.species, pokemonIndex) };
    }
  }
  return next;
}
