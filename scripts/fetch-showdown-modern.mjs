// Genera la data base "moderna" (Gen 9) para Boundless Black 2 a partir de los
// archivos de data de Pokémon Showdown (licencia MIT).
//
// Los archivos .ts se descargan y se leen con un parser de literales: nunca se
// ejecutan. Salida en el formato que ya consume la app (mismo shape que Redux):
//
//   data/games/bb2/reference/pokemon-canonical.json
//   data/games/bb2/reference/pokemon-canonical-learnsets.json
//   data/games/bb2/reference/moves-canonical.json
//   data/games/bb2/reference/abilities-canonical.json
//   data/games/bb2/reference/items-canonical.json
//   data/games/bb2/reference/showdown-source.json   (ref + fecha)
//   data/games/bb2/reference/sprite-form-ids.json   (slug de forma -> id de PokéAPI, para sprites 2D)
//   data/games/bb2/local-dex/species-list.json
//
// Uso:
//   node scripts/fetch-showdown-modern.mjs [--ref master] [--cache-dir dir] [--offline]

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { parseExportedLiteral } from "./lib/parse-js-literal.mjs";

const ROOT = process.cwd();
const GAME_DIR = path.join(ROOT, "data", "games", "bb2");
const REFERENCE_DIR = path.join(GAME_DIR, "reference");
const LOCAL_DEX_DIR = path.join(GAME_DIR, "local-dex");

const SOURCE_FILES = {
  pokedex: "data/pokedex.ts",
  learnsets: "data/learnsets.ts",
  moves: "data/moves.ts",
  abilities: "data/abilities.ts",
  items: "data/items.ts",
  movesText: "data/text/moves.ts",
  abilitiesText: "data/text/abilities.ts",
  itemsText: "data/text/items.ts",
};

const EXCLUDED_NONSTANDARD = new Set(["CAP", "Custom", "LGPE", "Gigantamax"]);
const GENERATION_LIMITS = [151, 251, 386, 493, 649, 721, 809, 905, 1025];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];

function parseArgs(argv) {
  const args = {
    ref: "master",
    cacheDir: path.join(GAME_DIR, ".cache", "showdown"),
    offline: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--ref") {
      args.ref = argv[++index];
    } else if (value === "--cache-dir") {
      args.cacheDir = path.resolve(ROOT, argv[++index]);
    } else if (value === "--offline") {
      args.offline = true;
    }
  }
  return args;
}

export function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.:]/g, "")
    .replace(/\s+/g, "-");
}

function toId(value) {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function generationForDex(dex) {
  const index = GENERATION_LIMITS.findIndex((limit) => dex <= limit);
  return index >= 0 ? index + 1 : null;
}

function generationLabel(gen, style = "upper") {
  if (!gen) return null;
  return style === "upper" ? `GENERATION ${ROMAN[gen - 1]}` : `Generation ${ROMAN[gen - 1].charAt(0)}${ROMAN[gen - 1].slice(1).toLowerCase()}`;
}

async function loadSource(args, key) {
  const relative = SOURCE_FILES[key];
  const cachePath = path.join(args.cacheDir, args.ref, relative);
  if (!args.offline || !existsSync(cachePath)) {
    if (args.offline) {
      throw new Error(`Missing cached file ${cachePath}`);
    }
    const url = `https://raw.githubusercontent.com/smogon/pokemon-showdown/${args.ref}/${relative}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`${url} -> ${response.status}`);
    }
    const text = await response.text();
    await mkdir(path.dirname(cachePath), { recursive: true });
    await writeFile(cachePath, text);
    console.log(`Downloaded ${relative} (${text.length} chars)`);
  }
  return parseExportedLiteral(await readFile(cachePath, "utf8"));
}

function isIncludedSpecies(entry) {
  if (!entry || typeof entry.num !== "number" || entry.num <= 0) return false;
  if (EXCLUDED_NONSTANDARD.has(entry.isNonstandard)) return false;
  const forme = String(entry.forme ?? "");
  if (/Gmax|Totem/.test(forme)) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Evoluciones

const EVO_TRIGGERS = {
  undefined: "level-up",
  levelFriendship: "level-up",
  levelHold: "level-up",
  levelMove: "level-up",
  levelExtra: "level-up",
  useItem: "use-item",
  trade: "trade",
  other: "other",
};

function mapEvolutionDetail(target) {
  const condition = String(target.evoCondition ?? "");
  const timeOfDay = /\bday\b|during the day/i.test(condition)
    ? "day"
    : /\bnight\b/i.test(condition)
      ? "night"
      : "";
  const gender = target.gender === "F" ? 1 : target.gender === "M" ? 2 : null;

  return {
    target: target.name,
    trigger: EVO_TRIGGERS[target.evoType] ?? target.evoType ?? "level-up",
    minLevel: target.evoLevel ?? null,
    item: target.evoType === "useItem" ? target.evoItem ?? null : null,
    heldItem: target.evoType === "levelHold" || target.evoType === "trade" ? target.evoItem ?? null : null,
    knownMove: target.evoMove ?? null,
    knownMoveType: null,
    minHappiness: target.evoType === "levelFriendship" ? 160 : null,
    minBeauty: null,
    minAffection: null,
    partySpecies: null,
    partyType: null,
    tradeSpecies: null,
    timeOfDay,
    location: null,
    gender,
    relativePhysicalStats: null,
    needsOverworldRain: /rain/i.test(condition),
    turnUpsideDown: /upside/i.test(condition),
    condition: condition || null,
  };
}

// ---------------------------------------------------------------------------
// Learnsets

function pickLatestLearnset(learnset) {
  const sources = Object.values(learnset ?? {}).flat();
  const gens = sources.map((source) => Number.parseInt(source, 10)).filter(Number.isFinite);
  return gens.length ? Math.max(...gens) : null;
}

function buildLearnsets(learnsetEntry, moveNames) {
  const learnset = learnsetEntry?.learnset;
  if (!learnset) return null;
  const gen = pickLatestLearnset(learnset);
  if (!gen) return null;

  const levelUp = [];
  const machines = [];
  for (const [moveId, sources] of Object.entries(learnset)) {
    const move = moveNames.get(moveId);
    if (!move) continue;
    const current = sources.filter((source) => Number.parseInt(source, 10) === gen);
    const levels = current
      .filter((source) => source.slice(String(gen).length).startsWith("L"))
      .map((source) => Number.parseInt(source.slice(String(gen).length + 1), 10));
    // Nivel 0 = movimiento al evolucionar; la app lo trata como nivel 1.
    for (const level of new Set(levels.map((value) => Math.max(1, value)))) {
      levelUp.push({ level, move });
    }
    if (current.some((source) => source.slice(String(gen).length) === "M")) {
      machines.push({ source: "TM", move, tab: "tm", machineNumber: null });
    }
    if (current.some((source) => source.slice(String(gen).length) === "T")) {
      machines.push({ source: "Tutor", move, tab: "tutor", machineNumber: null });
    }
  }

  levelUp.sort((left, right) => left.level - right.level || left.move.localeCompare(right.move));
  machines.sort((left, right) => left.tab.localeCompare(right.tab) || left.move.localeCompare(right.move));
  return { levelUp, machines, sourceGeneration: gen };
}

// ---------------------------------------------------------------------------
// Builders

function buildPokemon(pokedex, learnsets, moveNames) {
  const included = Object.entries(pokedex).filter(([, entry]) => isIncludedSpecies(entry));
  const byName = new Map(included.map(([id, entry]) => [entry.name, { id, entry }]));

  const canonical = {};
  const learnsetIndex = {};
  const speciesList = [];

  for (const [id, entry] of included) {
    const slug = normalize(entry.name);
    const isBaseForm = !entry.baseSpecies || entry.baseSpecies === entry.name;
    const stats = { ...entry.baseStats };
    stats.bst = Object.values(entry.baseStats).reduce((sum, value) => sum + value, 0);
    const abilities = Array.from(new Set(Object.values(entry.abilities ?? {})));
    const evolutions = (entry.evos ?? []).map((name) => byName.get(name)?.entry).filter(Boolean);
    const gen = generationForDex(entry.num);

    const record = {
      id: entry.num,
      dex: entry.num,
      slug,
      name: entry.name,
      baseSpecies: entry.baseSpecies ?? entry.name,
      forme: entry.forme ?? null,
      types: entry.types,
      abilities,
      generation: generationLabel(gen),
      category: null,
      height: entry.heightm ?? null,
      weight: entry.weightkg ?? null,
      flavorText: null,
      stats,
      requiredItem: entry.requiredItem ?? null,
      isMega: /^Mega(-[XYZ])?$/.test(entry.forme ?? ""),
      isPrimal: entry.forme === "Primal",
      battleOnly: entry.battleOnly ?? null,
      nextEvolutions: evolutions.map((target) => target.name),
      evolutionDetails: evolutions.map(mapEvolutionDetail),
      showdownId: id,
    };

    // Las especies base usan clave "001" (igual que Redux) y las formas su slug.
    const key = isBaseForm ? String(entry.num).padStart(3, "0") : slug;
    if (canonical[key]) {
      continue;
    }
    canonical[key] = record;

    // Learnsets: las formas sin learnset propio (megas, formas de batalla)
    // heredan de su forma base o de la forma de la que cambian.
    const fallbackIds = [
      id,
      toId(entry.changesFrom ?? ""),
      toId(entry.battleOnly ?? ""),
      toId(entry.baseSpecies ?? ""),
    ].filter(Boolean);
    const learnsetSource = fallbackIds.map((candidate) => learnsets[candidate]).find((value) => value?.learnset);
    const built = buildLearnsets(learnsetSource, moveNames);
    if (built) {
      learnsetIndex[slug] = { levelUp: built.levelUp, machines: built.machines };
    }

    if (isBaseForm) {
      speciesList.push({ name: entry.name, slug, dex: entry.num, types: entry.types });
    }
  }

  speciesList.sort((left, right) => left.dex - right.dex || left.name.localeCompare(right.name));
  return { canonical, learnsetIndex, speciesList };
}

function buildMoves(moves, movesText) {
  const index = {};
  for (const [id, move] of Object.entries(moves)) {
    if (!move?.name || move.num <= 0) continue;
    if (EXCLUDED_NONSTANDARD.has(move.isNonstandard)) continue;
    if (move.isZ || move.isMax) continue;
    const slug = normalize(move.name);
    const text = movesText[id] ?? {};
    index[slug] = {
      slug,
      name: move.name,
      type: move.type,
      power: move.basePower ? move.basePower : null,
      accuracy: move.accuracy === true ? null : move.accuracy ?? null,
      pp: move.pp ?? null,
      damageClass: String(move.category ?? "status").toLowerCase(),
      priority: move.priority ?? 0,
      description: text.shortDesc ?? text.desc ?? "",
    };
  }
  return sortObject(index);
}

function buildAbilities(abilities, abilitiesText) {
  const index = {};
  for (const [id, ability] of Object.entries(abilities)) {
    if (!ability?.name || ability.num <= 0) continue;
    if (EXCLUDED_NONSTANDARD.has(ability.isNonstandard)) continue;
    const slug = normalize(ability.name);
    const text = abilitiesText[id] ?? {};
    index[slug] = {
      slug,
      name: ability.name,
      generation: generationLabel(abilityGeneration(ability.num), "title"),
      effect: text.shortDesc ?? text.desc ?? "",
    };
  }
  return sortObject(index);
}

function abilityGeneration(num) {
  const limits = [0, 0, 76, 123, 164, 191, 233, 267, 310, Infinity];
  const index = limits.findIndex((limit, position) => position >= 3 && num <= limit);
  return index >= 0 ? index : null;
}

function itemCategory(item) {
  if (item.megaStone) return "Mega Stones";
  if (item.isBerry) return "Berries";
  if (item.onPlate) return "Plates";
  if (item.onMemory) return "Memories";
  if (item.onDrive) return "Drives";
  if (item.isGem) return "Jewels";
  if (item.isChoice) return "Choice";
  if (item.isPokeball) return "Standard Balls";
  if (item.evolution || /Stone$/.test(item.name)) return "Evolution";
  return "Held Items";
}

function buildItems(items, itemsText) {
  const index = {};
  for (const [id, item] of Object.entries(items)) {
    if (!item?.name || item.num <= 0) continue;
    if (EXCLUDED_NONSTANDARD.has(item.isNonstandard)) continue;
    if (item.zMove) continue;
    const slug = normalize(item.name);
    const text = itemsText[id] ?? {};
    index[slug] = {
      slug,
      name: item.name,
      category: itemCategory(item),
      cost: null,
      flingPower: item.fling?.basePower ?? null,
      flingEffect: null,
      consumable: Boolean(item.isBerry || item.isGem),
      effect: text.shortDesc ?? text.desc ?? "",
      megaStone: item.megaStone ?? null,
      sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${slug}.png`,
    };
  }
  return sortObject(index);
}

// ---------------------------------------------------------------------------
// Sprites: las formas usan ids >10000 de PokéAPI. Solo se consulta la lista de
// nombres (1 request, cacheada).

const SPRITE_ALIASES = {
  "darmanitan-galar": "darmanitan-galar-standard",
  "necrozma-dusk-mane": "necrozma-dusk",
  "necrozma-dawn-wings": "necrozma-dawn",
  "zygarde-10%": "zygarde-10",
  "greninja-bond": "greninja-battle-bond",
  "rockruff-dusk": "rockruff-own-tempo",
  "minior-meteor": "minior-red-meteor",
  "maushold-four": "maushold-family-of-four",
  "pichu-spiky-eared": "pichu",
};

async function loadPokeApiNames(args) {
  const cachePath = path.join(args.cacheDir, "..", "pokeapi", "pokemon-list.json");
  if (!args.offline || !existsSync(cachePath)) {
    if (args.offline) {
      throw new Error(`Missing cached file ${cachePath}`);
    }
    const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=2000");
    if (!response.ok) {
      throw new Error(`PokéAPI list -> ${response.status}`);
    }
    await mkdir(path.dirname(cachePath), { recursive: true });
    await writeFile(cachePath, await response.text());
  }
  const payload = JSON.parse(await readFile(cachePath, "utf8"));
  return new Map(
    payload.results.map((entry) => [entry.name, Number(entry.url.split("/").filter(Boolean).at(-1))]),
  );
}

function buildSpriteFormIds(canonical, pokeApiIds) {
  const names = Array.from(pokeApiIds.keys());
  const result = {};
  const unresolved = [];
  for (const record of Object.values(canonical)) {
    if (!record.forme) continue;
    const slug = record.slug;
    const candidates = [slug, SPRITE_ALIASES[slug]].filter(Boolean);
    let id = candidates.map((name) => pokeApiIds.get(name)).find(Boolean);
    if (!id) {
      const prefixed = names.filter((name) => name.startsWith(slug) && pokeApiIds.get(name) > 10000);
      if (prefixed.length === 1) id = pokeApiIds.get(prefixed[0]);
    }
    if (id && id > 10000) {
      result[slug] = id;
    } else {
      unresolved.push(slug);
    }
  }
  if (unresolved.length) {
    console.log(`Formas sin sprite propio (usan el de la especie base): ${unresolved.join(", ")}`);
  }
  return sortObject(result);
}

function sortObject(record) {
  return Object.fromEntries(Object.entries(record).sort(([left], [right]) => left.localeCompare(right)));
}

async function writeJson(filePath, value, { compact = false } = {}) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, compact ? 0 : 2)}\n`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const sources = {};
  for (const key of Object.keys(SOURCE_FILES)) {
    sources[key] = await loadSource(args, key);
  }

  const moves = buildMoves(sources.moves, sources.movesText);
  const moveNames = new Map(
    Object.entries(sources.moves)
      .filter(([, move]) => move?.name && !move.isZ && !move.isMax && !EXCLUDED_NONSTANDARD.has(move.isNonstandard))
      .map(([id, move]) => [id, move.name]),
  );
  const { canonical, learnsetIndex, speciesList } = buildPokemon(sources.pokedex, sources.learnsets, moveNames);
  const abilities = buildAbilities(sources.abilities, sources.abilitiesText);
  const items = buildItems(sources.items, sources.itemsText);

  await writeJson(path.join(REFERENCE_DIR, "pokemon-canonical.json"), canonical);
  await writeJson(path.join(REFERENCE_DIR, "pokemon-canonical-learnsets.json"), learnsetIndex, { compact: true });
  await writeJson(path.join(REFERENCE_DIR, "moves-canonical.json"), moves);
  await writeJson(path.join(REFERENCE_DIR, "abilities-canonical.json"), abilities);
  await writeJson(path.join(REFERENCE_DIR, "items-canonical.json"), items);
  await writeJson(path.join(REFERENCE_DIR, "showdown-source.json"), {
    repository: "smogon/pokemon-showdown",
    ref: args.ref,
    generatedAt: new Date().toISOString(),
  });
  await writeJson(path.join(LOCAL_DEX_DIR, "species-list.json"), speciesList);
  await writeJson(
    path.join(REFERENCE_DIR, "sprite-form-ids.json"),
    buildSpriteFormIds(canonical, await loadPokeApiNames(args)),
  );

  console.log(
    `BB2 base data: ${Object.keys(canonical).length} pokémon/formas, ${speciesList.length} especies, ` +
      `${Object.keys(learnsetIndex).length} learnsets, ${Object.keys(moves).length} moves, ` +
      `${Object.keys(abilities).length} abilities, ${Object.keys(items).length} items`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
