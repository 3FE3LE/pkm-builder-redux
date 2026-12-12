// Extrae la data real de Boundless Black 2 desde su documentación oficial
// (https://magickappy.github.io/boundless-black-2/docs/).
//
// La página trae un bloque <script type="application/json" id="dexdata"> con
// stats, tipos, habilidades, learnsets (nivel/MT/tutor/huevo), movimientos y
// evoluciones de la ROM. Ese bloque se lee con JSON.parse (no se ejecuta nada).
// El resto (encuentros, entrenadores, level caps, MT, legendarios) se lee del
// HTML con expresiones regulares sobre su estructura de clases.
//
// Requiere la base moderna (`pnpm fetch:bb2`) para mapear nombres a slugs.
//
// Salida (data/games/bb2/):
//   reference/pokemon-overrides.json      ROM vs base moderna (+ pokemon-overrides-custom.json)
//   reference/ability-overrides.json      habilidades que la base no trae
//   reference/wild-areas.json             encuentros por zona (WorldArea[])
//   reference/gift-pokemon.json           legendarios y secretos (WorldGift[])
//   reference/trade-pokemon.json          (vacío por ahora)
//   reference/item-locations.json         MT y objetos clave por zona
//   reference/level-caps.json             level caps por medalla
//   reference/tms.json                    MT nuevas y dónde conseguirlas
//   reference/trainers.json               equipos de entrenadores (por modo/variante)
//   reference/run-progression.json        checkpoints, combates clave y zonas por checkpoint
//   local-dex/move-index.json             movimientos de la ROM (nombres modernos)
//   local-dex/dex-docs.json               docs para la dex
//
// Uso:
//   node scripts/extract-bb2-docs.mjs [--offline] [--file ruta/a/docs.html]

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const GAME_DIR = path.join(ROOT, "data", "games", "bb2");
const REFERENCE_DIR = path.join(GAME_DIR, "reference");
const LOCAL_DEX_DIR = path.join(GAME_DIR, "local-dex");
const DOCS_URL = "https://magickappy.github.io/boundless-black-2/docs/";
const CACHE_FILE = path.join(GAME_DIR, ".cache", "docs", "index.html");

function parseArgs(argv) {
  const args = { offline: false, file: null };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--offline") args.offline = true;
    else if (argv[index] === "--file") args.file = path.resolve(ROOT, argv[++index]);
  }
  return args;
}

async function loadDocsHtml(args) {
  if (args.file) return readFile(args.file, "utf8");
  if (!args.offline || !existsSync(CACHE_FILE)) {
    if (args.offline) throw new Error(`Missing cached docs ${CACHE_FILE}`);
    const response = await fetch(DOCS_URL);
    if (!response.ok) throw new Error(`${DOCS_URL} -> ${response.status}`);
    const html = await response.text();
    await mkdir(path.dirname(CACHE_FILE), { recursive: true });
    await writeFile(CACHE_FILE, html);
    console.log(`Downloaded docs (${html.length} chars)`);
  }
  return readFile(CACHE_FILE, "utf8");
}

async function readJson(filePath, fallback) {
  if (!existsSync(filePath)) return fallback;
  return JSON.parse(await readFile(filePath, "utf8"));
}

async function writeJson(filePath, value, { compact = false } = {}) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, compact ? 0 : 2)}\n`);
}

// ---------------------------------------------------------------------------
// Utilidades de texto

export function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.:]/g, "")
    .replace(/\s+/g, "-");
}

export function compareKey(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/♀/g, "f")
    .replace(/♂/g, "m")
    .replace(/[^a-z0-9]/g, "");
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(value) {
  return String(value ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === "#") {
      const number = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return String.fromCodePoint(number);
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

export function stripTags(value) {
  return decodeEntities(String(value ?? "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

/** Devuelve el contenido de <main id="...">…</main>. */
function sliceMain(html, id) {
  const start = html.indexOf(`<main id="${id}"`);
  if (start < 0) return "";
  const end = html.indexOf("</main>", start);
  return html.slice(start, end < 0 ? html.length : end);
}

/** Divide `text` en bloques que empiezan con `opener` (regex con flag g). */
function splitBlocks(text, opener) {
  const starts = [...text.matchAll(opener)].map((match) => match.index);
  return starts.map((start, index) => text.slice(start, starts[index + 1] ?? text.length));
}

function firstMatch(text, regex) {
  const match = regex.exec(text);
  return match ? stripTags(match[1]) : null;
}

// ---------------------------------------------------------------------------
// Resolución de nombres de la ROM -> slugs de la base moderna

const REGION_STEMS = {
  alolan: "alola",
  galarian: "galar",
  hisuian: "hisui",
  paldean: "paldea",
  female: "f",
  male: "m",
};
const NAME_STOPWORDS = new Set([
  "form", "forme", "cap", "mask", "plumage", "breed", "type", "mode", "style", "standard", "battle",
]);

function nameTokens(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']s\b/g, "")
    .replace(/[’'.]/g, "")
    .split(/[^a-z0-9%]+/)
    .filter(Boolean)
    .map((token) => REGION_STEMS[token] ?? token)
    .map((token) => (token === "gigantamax" ? "gmax" : token));
}

export function createSpeciesResolver(canonical) {
  const records = Object.values(canonical);
  const baseByKey = new Map();
  const formsByBase = new Map();
  for (const record of records) {
    if (!record.forme) {
      baseByKey.set(compareKey(record.name), record);
    } else {
      const list = formsByBase.get(record.baseSpecies) ?? [];
      list.push(record);
      formsByBase.set(record.baseSpecies, list);
    }
  }

  function resolveBase(name) {
    return baseByKey.get(compareKey(name)) ?? null;
  }

  /** Resuelve una forma de la ROM dentro de las formas de `base`. */
  function resolveForm(romName, base) {
    const baseTokens = new Set(nameTokens(base.name));
    const wanted = nameTokens(romName).filter((token) => !baseTokens.has(token));
    const wantedSet = new Set(wanted);
    const significant = wanted.filter((token) => !NAME_STOPWORDS.has(token));
    let best = null;
    if (!significant.length) return null;
    for (const form of formsByBase.get(base.name) ?? []) {
      const formTokens = nameTokens(form.forme).filter((token) => !NAME_STOPWORDS.has(token));
      if (!formTokens.length) continue;
      // Todas las palabras significativas de la ROM deben estar en la forma.
      if (!significant.every((token) => formTokens.includes(token))) continue;
      const extras = formTokens.filter((token) => !wantedSet.has(token)).length;
      if (!best || extras < best.extras) best = { form, extras };
    }
    return best?.form ?? null;
  }

  /** Slug para una forma que no existe en la base (p. ej. megas nuevas de BB2). */
  function syntheticFormSlug(romName, base) {
    const baseTokens = new Set(nameTokens(base.name));
    const extra = nameTokens(romName).filter((token) => !baseTokens.has(token) && !NAME_STOPWORDS.has(token));
    // "Mega" y "Gmax" van primero, como en Showdown (charizard-mega-x).
    extra.sort((left, right) => Number(right === "mega" || right === "gmax") - Number(left === "mega" || left === "gmax"));
    return normalize([base.name, ...extra].join("-"));
  }

  function syntheticFormName(romName, base) {
    const slug = syntheticFormSlug(romName, base);
    const suffix = slug.slice(normalize(base.name).length + 1);
    return `${base.name}-${suffix
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("-")}`;
  }

  return { resolveBase, resolveForm, syntheticFormSlug, syntheticFormName };
}

// ---------------------------------------------------------------------------
// Pokémon de la ROM (dexdata)

function parseDexData(html) {
  const match = /<script type="application\/json" id="dexdata">([\s\S]*?)<\/script>/.exec(html);
  if (!match) throw new Error("dexdata block not found in docs");
  return JSON.parse(match[1]);
}

function buildMoveNameResolver(dexdata, modernMoves) {
  const modernByKey = new Map(Object.values(modernMoves).map((move) => [compareKey(move.name), move]));
  const aliases = {
    // nombres abreviados de Gen 5 que no coinciden quitando espacios
    hijumpkick: "highjumpkick",
    selfdestruct: "selfdestruct",
    vicegrip: "visegrip",
    smellingsalt: "smellingsalts",
    faintattack: "feintattack",
    electerrain: "electricterrain",
  };
  const byId = new Map();
  for (const [id, row] of Object.entries(dexdata.moves)) {
    const [romName, typeIndex, categoryIndex, power, accuracy, pp] = row;
    const key = compareKey(romName);
    const modern = modernByKey.get(aliases[key] ?? key) ?? null;
    byId.set(Number(id), {
      romName,
      name: modern?.name ?? romName,
      type: dexdata.types[typeIndex],
      damageClass: String(dexdata.cats[categoryIndex] ?? "Status").toLowerCase(),
      // La ROM usa 1 para potencia variable (Hidden Power, Low Kick, …).
      power: power > 1 ? power : null,
      accuracy: accuracy && accuracy <= 100 ? accuracy : null,
      pp: pp ?? null,
      modern,
    });
  }
  return byId;
}

const STONE_LIKE = /(Stone|Apple|Cuff|Wreath|Augurite|Alloy|Pot|Sweet|Scroll|Armor|Coin|Cup|Peat Block)$/;

function mapEdgeToEvolution(targetName, condition) {
  const text = String(condition ?? "");
  const levelMatch = /^Lv (\d+)/.exec(text);
  const item = (/^([A-Z][\w' .-]+?)(?:,|$)/.exec(text)?.[1] ?? "").trim();
  const heldItem = /holding ([\w' .-]+?)(?:,|$)/.exec(text)?.[1]?.trim() ?? null;
  const knownMove = /knowing (?!a )([\w' -]+?)(?:,|$)/.exec(text)?.[1]?.trim() ?? null;
  let trigger = "other";
  if (levelMatch || /^Level up|^High friendship/.test(text)) trigger = "level-up";
  else if (/^Trade/.test(text)) trigger = "trade";
  else if (item && (STONE_LIKE.test(item) || /^Thunderstone$/.test(item))) trigger = "use-item";

  return {
    target: targetName,
    trigger,
    minLevel: levelMatch ? Number(levelMatch[1]) : null,
    item: trigger === "use-item" ? item.replace(/^Thunderstone$/, "Thunder Stone") : null,
    heldItem,
    knownMove,
    knownMoveType: /knowing a ([A-Z][a-z]+)-type move/.exec(text)?.[1] ?? null,
    minHappiness: /High friendship/.test(text) ? 160 : null,
    minBeauty: null,
    minAffection: null,
    partySpecies: /with ([A-Z][\w-]+) in the party/.exec(text)?.[1] ?? null,
    partyType: /with a ([A-Z][a-z]+)-type in the party/.exec(text)?.[1] ?? null,
    tradeSpecies: /Trade for ([A-Z][\w-]+)/.exec(text)?.[1] ?? null,
    timeOfDay: /\bnight\b/.test(text) ? "night" : /\bday\b/.test(text) ? "day" : /\bevening\b/.test(text) ? "dusk" : "",
    location: null,
    gender: /\bfemale\b/.test(text) ? 1 : /\bmale\b/.test(text) ? 2 : null,
    relativePhysicalStats: /Atk > Def/.test(text) ? 1 : /Atk < Def/.test(text) ? -1 : /Atk = Def/.test(text) ? 0 : null,
    needsOverworldRain: /\brain\b/.test(text),
    turnUpsideDown: false,
    condition: text || null,
  };
}

function buildRomPokemon(dexdata, canonical, moveById) {
  const resolver = createSpeciesResolver(canonical);
  const canonicalBySlug = new Map(Object.values(canonical).map((record) => [record.slug, record]));
  const abilityName = (id) => dexdata.abilities[id]?.[0] ?? null;
  const moveName = (id) => moveById.get(Number(id))?.name ?? null;

  // 1. Resolver cada entrada de la ROM a un slug.
  const byKey = new Map();
  const baseByRomDex = new Map();
  for (const mon of dexdata.mons.filter((entry) => entry.k.endsWith("-0"))) {
    const base = resolver.resolveBase(mon.n);
    if (!base) {
      console.warn(`Especie base sin match: ${mon.n}`);
      continue;
    }
    byKey.set(mon.k, { mon, slug: base.slug, name: base.name, dex: base.dex, base, existing: true });
    baseByRomDex.set(mon.k.split("-")[0], base);
  }

  const synthetic = [];
  for (const mon of dexdata.mons.filter((entry) => !entry.k.endsWith("-0"))) {
    const base = baseByRomDex.get(mon.k.split("-")[0]);
    if (!base) continue;
    const form = resolver.resolveForm(mon.n, base);
    if (form) {
      byKey.set(mon.k, { mon, slug: form.slug, name: form.name, dex: base.dex, base, existing: true });
    } else {
      const slug = resolver.syntheticFormSlug(mon.n, base);
      byKey.set(mon.k, { mon, slug, name: resolver.syntheticFormName(mon.n, base), dex: base.dex, base, existing: false });
      synthetic.push(`${mon.n} -> ${slug}`);
    }
  }
  if (synthetic.length) {
    console.log(`Formas nuevas de la ROM (se agregan como entry): ${synthetic.length}`);
  }

  // 2. Evoluciones desde las aristas de la ROM.
  const evolutionsByKey = new Map();
  // Cambios de forma dentro de la especie: "Holding Charizardite G", "Knowing Dragon Ascent".
  const formRequirements = new Map();
  for (const [fromKey, toKey, condition] of dexdata.edges) {
    const target = byKey.get(toKey);
    const source = byKey.get(fromKey);
    if (!target || !source) continue;
    // Aristas dentro de la misma especie = cambios de forma (megas, etc.), no evoluciones.
    if (target.base.slug === source.base.slug) {
      const text = String(condition ?? "");
      const requiredItem = /^Holding (.+)$/.exec(text)?.[1]?.trim();
      const requiredMove = /^Knowing (.+)$/.exec(text)?.[1]?.trim();
      if (requiredItem || requiredMove) {
        formRequirements.set(toKey, {
          ...(requiredItem ? { requiredItem } : {}),
          ...(requiredMove ? { requiredMove } : {}),
        });
      }
      continue;
    }
    const list = evolutionsByKey.get(fromKey) ?? [];
    list.push(mapEdgeToEvolution(target.name, condition));
    evolutionsByKey.set(fromKey, list);
  }

  // 3. Overrides por slug.
  const overrides = {};
  for (const resolved of byKey.values()) {
    const { mon } = resolved;
    const types = mon.t.map((index) => dexdata.types[index]);
    const [hp, atk, def, spa, spd, spe] = mon.s;
    const stats = { hp, atk, def, spa, spd, spe, bst: hp + atk + def + spa + spd + spe };
    const abilities = Array.from(new Set([...(mon.a ?? []), mon.h].filter((id) => id != null).map(abilityName).filter(Boolean)));
    const levelUp = (mon.lv ?? [])
      .map(([level, moveId]) => ({ level: Math.max(1, level), move: moveName(moveId) }))
      .filter((entry) => entry.move);
    const machines = [
      ...(mon.tm ?? []).map(([source, moveId]) => ({
        source,
        move: moveName(moveId),
        tab: source.startsWith("HM") ? "hm" : "tm",
        machineNumber: Number(source.replace(/\D/g, "")) || null,
      })),
      ...(mon.mt ?? []).map(([placeIndex, moveId]) => ({
        source: dexdata.places[placeIndex] ? `Tutor (${dexdata.places[placeIndex]})` : "Tutor",
        move: moveName(moveId),
        tab: "tutor",
        machineNumber: null,
      })),
    ].filter((entry) => entry.move);
    const eggMoves = (mon.egg ?? []).map(moveName).filter(Boolean);
    const evolutionDetails = evolutionsByKey.get(mon.k) ?? [];

    const requirement = formRequirements.get(mon.k) ?? {};
    const override = {
      dex: resolved.dex,
      species: resolved.name,
      slug: resolved.slug,
      romName: mon.n,
      ...(mon.tag ? { tag: mon.tag } : {}),
      ...requirement,
      complete: { types, stats, abilities },
      learnsets: { levelUp, machines, eggMoves, replaceMachines: true },
      nextEvolutions: evolutionDetails.map((detail) => detail.target),
      evolutionDetails,
    };

    if (!resolved.existing) {
      const baseRecord = canonicalBySlug.get(resolved.base.slug) ?? resolved.base;
      override.entry = {
        id: resolved.dex,
        dex: resolved.dex,
        slug: resolved.slug,
        name: resolved.name,
        baseSpecies: resolved.base.name,
        forme: resolved.name.slice(resolved.base.name.length + 1),
        types,
        abilities,
        stats,
        generation: baseRecord.generation ?? null,
        height: baseRecord.height ?? null,
        weight: baseRecord.weight ?? null,
        isMega: mon.tag === "Mega",
        isPrimal: mon.tag === "Primal",
        ...requirement,
        romOnly: true,
      };
    }

    overrides[resolved.slug] = override;
  }

  // Formas sin learnset propio en la ROM (megas, Gigamax-mega) heredan el de su especie base.
  for (const resolved of byKey.values()) {
    const override = overrides[resolved.slug];
    const baseOverride = overrides[resolved.base.slug];
    const learnsets = override?.learnsets;
    if (!learnsets || override === baseOverride || !baseOverride) continue;
    if (!learnsets.levelUp.length && !learnsets.machines.length) {
      override.learnsets = { ...baseOverride.learnsets, inheritedFrom: resolved.base.slug };
    }
  }

  return { overrides, resolvedCount: byKey.size };
}

/**
 * Objetos de cambio de forma que la base moderna no tiene (Charizardite G, …),
 * con el mismo formato que items-canonical.json.
 */
export function buildRomFormItems(pokemonOverrides, modernItems) {
  const knownNames = new Set(Object.values(modernItems).map((item) => item.name));
  const items = {};
  for (const override of Object.values(pokemonOverrides)) {
    const itemName = override?.requiredItem;
    if (!itemName || knownNames.has(itemName)) continue;
    const baseName = override.entry?.baseSpecies ?? override.species.split("-")[0];
    const slug = normalize(itemName);
    const existing = items[slug];
    const megaStone = { ...(existing?.megaStone ?? {}), [baseName]: override.species };
    items[slug] = {
      slug,
      name: itemName,
      category: "Mega Stones",
      cost: null,
      flingPower: null,
      flingEffect: null,
      consumable: false,
      effect: `Si lo lleva ${baseName}, cambia a ${override.romName ?? override.species} en combate.`,
      megaStone,
      sprite: null,
      romOnly: true,
    };
  }
  return items;
}

/** Busca el nombre de especie de la app para un nombre que aparece en el HTML. */
function createDisplayNameResolver(dexdata, overrides) {
  const byRomName = new Map();
  for (const override of Object.values(overrides)) {
    byRomName.set(compareKey(override.romName), override.species);
    byRomName.set(compareKey(override.species), override.species);
  }
  return (name) => {
    const cleaned = String(name ?? "").replace(/^Shiny\s+/, "");
    const direct = byRomName.get(compareKey(cleaned));
    if (direct) return direct;
    // Formas cosméticas que la ROM no lista (p. ej. "Summer Deerling", "East Gastrodon 2").
    const words = cleaned.split(/\s+/).filter((word) => !/^\d+$/.test(word));
    for (let start = 0; start < words.length; start += 1) {
      for (let end = words.length; end > start; end -= 1) {
        const candidate = byRomName.get(compareKey(words.slice(start, end).join(" ")));
        if (candidate) return candidate;
      }
    }
    return cleaned;
  };
}

// ---------------------------------------------------------------------------
// Secciones HTML

function parseWildAreas(html, displayName) {
  const main = sliceMain(html, "wild");
  return splitBlocks(main, /<section class="route"/g).map((section) => {
    const area = firstMatch(section, /<h2>([\s\S]*?)<\/h2>/);
    const phase = /data-phase="([a-z]+)"/.exec(section)?.[1] ?? null;
    const methods = [];
    for (const block of splitBlocks(section, /<div class="method">/g)) {
      const method = firstMatch(block, /<h3>([\s\S]*?)<\/h3>/);
      if (!method) continue;
      const same = firstMatch(block, /<p class="same">([\s\S]*?)<\/p>/);
      const encounters = [...block.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, item]) => {
        const rawName = firstMatch(item, /<span class="name">([\s\S]*?)<\/span>/);
        const level = firstMatch(item, /<span class="lv">([\s\S]*?)<\/span>/)?.replace(/^Lv\s*/, "").replace(/–/g, "-") ?? "";
        return {
          species: displayName(rawName),
          level,
          rate: firstMatch(item, /<span class="odds">([\s\S]*?)<\/span>/),
        };
      });
      if (same && !encounters.length) {
        const previous = methods.at(-1);
        methods.push({ method, encounters: previous ? previous.encounters : [], sameAs: same });
      } else {
        methods.push({ method, encounters });
      }
    }
    return { area, phase, methods };
  });
}

function parseLevelCaps(html) {
  const main = sliceMain(html, "level-caps");
  return [...main.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, item], index) => {
    const stage = firstMatch(item, /<span class="lcstage">([\s\S]*?)<\/span>/);
    const capText = firstMatch(item, /<b[^>]*>([\s\S]*?)<\/b>/);
    const until = firstMatch(item, /<span class="lcuntil">([\s\S]*?)<\/span>/) || null;
    const badges = /^(\d+) badge/.exec(stage ?? "")?.[1];
    return {
      order: index,
      stage,
      badges: stage === "Start" ? 0 : badges ? Number(badges) : null,
      levelCap: /Lv (\d+)/.exec(capText ?? "")?.[1] ? Number(/Lv (\d+)/.exec(capText)[1]) : null,
      until,
      nextBoss: until ? until.replace(/^until you beat\s+/i, "") : null,
    };
  });
}

function parseKeyItemTable(main) {
  const rows = [];
  for (const section of splitBlocks(main, /<section class="keyitems[^"]*"/g)) {
    const group = firstMatch(section, /<h2>([\s\S]*?)<\/h2>/);
    let currentStage = null;
    const tokens = section.split(/(?=<div class="kigroup">|<div class="kirow">|<div class="kiset">)/);
    for (const token of tokens) {
      if (token.startsWith('<div class="kigroup">')) {
        currentStage = [firstMatch(token, /<b>([\s\S]*?)<\/b>/), firstMatch(token, /<span>([\s\S]*?)<\/span>/)]
          .filter(Boolean)
          .join(" · ");
      } else if (token.startsWith('<div class="kirow">')) {
        const name = firstMatch(token, /<div class="kiwhere"><b>([\s\S]*?)<\/b>/);
        const where = firstMatch(token, /<div class="kiwhere"><b>[\s\S]*?<\/b><span>([\s\S]*?)<\/span>/);
        const badge = firstMatch(token, /<div class="kibadge"[^>]*><strong>([\s\S]*?)<\/strong>/);
        if (name) rows.push({ group, name, where, stage: badge ?? currentStage });
      } else if (token.startsWith('<div class="kiset">')) {
        const where = firstMatch(token, /<p>([\s\S]*?)<\/p>/);
        for (const [, item] of token.matchAll(/<li>([\s\S]*?)<\/li>/g)) {
          rows.push({ group, name: stripTags(item), where, stage: currentStage });
        }
      }
    }
  }
  return rows;
}

function parseTms(html) {
  return parseKeyItemTable(sliceMain(html, "tms")).map((row) => {
    const match = /^(TM|HM)(\d+)\s+(.+)$/.exec(row.name);
    return {
      machine: match ? `${match[1]}${match[2]}` : row.name,
      move: match ? match[3] : null,
      where: row.where,
      stage: row.stage,
      group: row.group,
    };
  });
}

function parseLegendaryArticles(html, id, displayName) {
  const main = sliceMain(html, id);
  return splitBlocks(main, /<article class="secret legend"/g).map((article) => {
    const heading = /<h2>([\s\S]*?)<\/h2>/.exec(article)?.[1] ?? "";
    const level = firstMatch(heading, /<span class="llv">([\s\S]*?)<\/span>/)?.replace(/^Lv\s*/, "") ?? "";
    const rawName = stripTags(heading.replace(/<span class="llv">[\s\S]*?<\/span>/, ""));
    const facts = {};
    for (const [, key, value] of article.matchAll(/<dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd>/g)) {
      facts[stripTags(key).toLowerCase()] = stripTags(value);
    }
    return {
      name: displayName(rawName),
      shiny: /^Shiny\s/.test(rawName),
      level,
      needs: firstMatch(article, /<p class="lneeds">([\s\S]*?)<\/p>/),
      where: facts.where ?? "",
      trigger: facts.trigger ?? null,
    };
  });
}

const NATURES = new Set([
  "Hardy", "Lonely", "Brave", "Adamant", "Naughty", "Bold", "Docile", "Relaxed", "Impish", "Lax",
  "Timid", "Hasty", "Serious", "Jolly", "Naive", "Modest", "Mild", "Quiet", "Bashful", "Rash",
  "Calm", "Gentle", "Sassy", "Careful", "Quirky",
]);

function parsePokeCard(card, displayName) {
  const nameBlock = /<p class="pname">([\s\S]*?)<\/p>/.exec(card)?.[1] ?? "";
  const item = firstMatch(card, /<span class="held"[^>]*>([\s\S]*?)<\/span>/);
  const factsHtml = card.replace(/<span class="fact"><span class="held"[^>]*>[\s\S]*?<\/span><\/span>/g, "");
  const facts = [...factsHtml.matchAll(/<span class="fact">([\s\S]*?)<\/span>/g)].map(([, value]) => stripTags(value));
  return {
    species: displayName(stripTags(nameBlock.replace(/<span class="plv"[\s\S]*?<\/span>/, ""))),
    level: Number(/data-lv="(\d+)"/.exec(nameBlock)?.[1] ?? /Lv (\d+)/.exec(stripTags(nameBlock))?.[1] ?? 0) || null,
    item,
    nature: facts.find((fact) => NATURES.has(fact)) ?? null,
    ability: facts.find((fact) => !NATURES.has(fact)) ?? null,
    moves: [...card.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, move]) => stripTags(move)),
  };
}

const STARTER_ORDER = ["Snivy", "Tepig", "Oshawott"];

function parseTrainers(html, displayName) {
  const main = sliceMain(html, "trainers");
  const trainers = [];
  for (const place of splitBlocks(main, /<section class="place"/g)) {
    const location = firstMatch(place, /<h2>([\s\S]*?)<\/h2>/);
    for (const article of splitBlocks(place, /<article class="trainer"/g)) {
      const variants = [...article.matchAll(/<button class="vchip" data-pick="(\d+)"(?: data-mode="([a-z]+)")?[^>]*>([\s\S]*?)<\/button>/g)].map(
        ([, pick, mode, label]) => ({ pick: Number(pick), mode: mode ?? null, label: stripTags(label) }),
      );
      // Las cartas con variantes vienen envueltas en <div class="vcard" data-v>; las comunes no.
      const cards = splitBlocks(article, /<div class="vcard"|(?<!data-v="\d+"(?: hidden)?>)<div class="poke">/g).filter((block) =>
        block.includes('class="pname"'),
      );
      const parties = new Map();
      for (const card of cards) {
        const variant = /^<div class="vcard" data-v="(\d+)"/.exec(card)?.[1];
        const key = variant == null ? "all" : Number(variant);
        const list = parties.get(key) ?? [];
        list.push(parsePokeCard(card, displayName));
        parties.set(key, list);
      }
      const shared = parties.get("all") ?? [];
      const byStarter = /data-by-starter/.test(article.slice(0, 200));
      const variantKeys = [...parties.keys()].filter((key) => key !== "all");
      let teams;
      if (variants.length) {
        teams = variants.map((variant) => ({ ...variant, party: [...shared, ...(parties.get(variant.pick) ?? [])] }));
      } else if (byStarter && variantKeys.length) {
        // data-v = starter elegido por el jugador, en el orden del selector de la página.
        teams = variantKeys.map((key) => ({
          pick: key,
          mode: null,
          label: STARTER_ORDER[key] ?? null,
          playerStarter: STARTER_ORDER[key]?.toLowerCase() ?? null,
          party: [...shared, ...(parties.get(key) ?? [])],
        }));
      } else {
        teams = [{ pick: 0, mode: null, label: null, party: shared.length ? shared : parties.get(0) ?? [] }];
      }
      trainers.push({
        location,
        phase: /data-phase="([a-z]+)"/.exec(article)?.[1] ?? null,
        trainerClass: firstMatch(article, /<p class="tclass">([\s\S]*?)<\/p>/),
        name: firstMatch(article, /<p class="tname">([\s\S]*?)<\/p>/),
        cap: firstMatch(article, /<span class="cap">([\s\S]*?)<\/span>/),
        byStarter,
        teams,
      });
    }
  }
  return trainers;
}

// ---------------------------------------------------------------------------
// Progresión de la run: checkpoints (por level cap), combates clave y zonas.

const BOSS_CLASS_RULES = [
  { test: (t) => t.trainerClass === "Leader", category: "gym" },
  { test: (t) => t.trainerClass === "Elite Four", category: "league" },
  { test: (t) => t.trainerClass === "Champion", category: "league" },
  { test: (t) => t.trainerClass === "Subway Boss", category: "facility" },
  { test: (t) => /Boss$|Admin$/.test(t.trainerClass ?? "") && t.trainerClass !== "Boss Trainer", category: "storyBoss" },
  { test: (t) => t.trainerClass === "Team Plasma" && t.name !== "Grunt", category: "storyBoss" },
  { test: (t) => t.trainerClass === "Pokémon Trainer" && t.location !== "Trainers' School", category: "storyBoss" },
  { test: (t) => t.name === "Red", category: "storyBoss" },
];

function slugId(value) {
  return normalize(value).replace(/[^a-z0-9-]/g, "");
}

export function buildRunProgression({ levelCaps, trainers, wildAreas }) {
  // Checkpoints: uno por etapa de level cap con jefe, más post-game y Johto.
  const stages = levelCaps.filter((cap) => cap.nextBoss);
  const milestones = [
    ...stages.map((cap, index) => ({
      id: `bb2-${index}`,
      label: cap.stage === "Start" ? "Inicio" : cap.stage,
      checkpoint: `Antes de ${cap.nextBoss}`,
      boss: cap.nextBoss,
      levelCap: cap.levelCap,
    })),
    { id: "bb2-post", label: "Post-game", checkpoint: "Después del Campeón", boss: null, levelCap: 100 },
    { id: "bb2-johto", label: "Johto", checkpoint: "Región de Johto", boss: null, levelCap: 100 },
  ];
  const milestoneByBoss = new Map(milestones.filter((m) => m.boss).map((m) => [m.boss, m.id]));
  const milestoneIndex = new Map(milestones.map((m, index) => [m.id, index]));

  // Los entrenadores vienen en orden de historia: la etapa avanza cada vez que
  // aparece el jefe que cierra la etapa actual (líder de gimnasio o Campeón).
  const isStageBoss = (trainer, milestone) =>
    Boolean(milestone?.boss) &&
    trainer.name === milestone.boss &&
    trainer.phase !== "post" &&
    (/Gym$/.test(trainer.location ?? "") || trainer.location === "Pokémon League");
  const assignments = [];
  let stage = 0;
  for (const trainer of trainers) {
    let milestoneId;
    if (trainer.phase === "johto") milestoneId = "bb2-johto";
    else if (trainer.phase === "post" || trainer.cap === "Post-game") milestoneId = "bb2-post";
    else milestoneId = milestones[Math.min(stage, stages.length - 1)].id;
    assignments.push(milestoneId);
    if (milestoneId === milestones[stage]?.id && isStageBoss(trainer, milestones[stage])) {
      stage += 1;
    }
  }

  // Combates clave.
  const encounters = [];
  const seenIds = new Set();
  for (const [trainerIndex, trainer] of trainers.entries()) {
    const currentMilestone = assignments[trainerIndex];
    const rule = BOSS_CLASS_RULES.find((entry) => entry.test(trainer));
    if (!rule) continue;

    const isPostgame = currentMilestone === "bb2-post" || currentMilestone === "bb2-johto";
    const milestone = milestones[milestoneIndex.get(currentMilestone)];
    const isMainLeader = rule.category === "gym" && /Gym$/.test(trainer.location ?? "") && milestone.boss === trainer.name;
    const isMainLeague = rule.category === "league" && trainer.location === "Pokémon League";
    const isRival = trainer.name === "Rival";
    const label = trainer.name === "Rival" ? `Rival (${trainer.location})` : trainer.name ?? trainer.trainerClass;
    let id = slugId(`${trainer.name}-${trainer.location}`);
    for (let suffix = 2; seenIds.has(id); suffix += 1) id = slugId(`${trainer.name}-${trainer.location}-${suffix}`);
    seenIds.add(id);

    const challengeTeam = trainer.teams.find((team) => team.mode === "challenge") ?? trainer.teams[0];
    const encounter = {
      id,
      order: encounters.length + 1,
      label,
      location: trainer.location,
      category: isPostgame ? "postgame" : isMainLeader ? "gym" : isMainLeague ? "league" : rule.category === "facility" ? "facility" : "storyBoss",
      affiliation: isPostgame
        ? "postgame"
        : isRival
          ? "rival"
          : rule.category === "gym" || rule.category === "league"
            ? "unova-league"
            : rule.category === "facility"
              ? "facility"
              : trainer.trainerClass === "Team Plasma"
                ? "team-plasma"
                : "independent",
      mode: "challenge",
      mandatory: !isPostgame && (isMainLeader || isMainLeague || isRival || trainer.name === "Ghetsis"),
      levelCap: milestone.levelCap ?? 100,
      documentation: "documented",
      milestoneId: currentMilestone,
    };
    if (trainer.byStarter && trainer.teams.length > 1) {
      encounter.bosses = trainer.teams.map((team) => ({
        label: `If you picked ${team.label}`,
        team: team.party.map((pokemon) => pokemon.species),
      }));
    } else {
      encounter.team = (challengeTeam?.party ?? []).map((pokemon) => pokemon.species);
    }
    encounters.push(encounter);
  }

  // Zonas por checkpoint: orden de la documentación + ubicación de los entrenadores.
  const milestoneByLocation = new Map();
  for (const [trainerIndex, trainer] of trainers.entries()) {
    if (trainer.location && !milestoneByLocation.has(trainer.location)) {
      milestoneByLocation.set(trainer.location, assignments[trainerIndex]);
    }
  }
  const areaChunks = Object.fromEntries(milestones.map((m) => [m.id, []]));
  let carry = milestones[0].id;
  for (const area of wildAreas) {
    let milestoneId;
    if (area.phase === "johto") milestoneId = "bb2-johto";
    else if (area.phase === "post") milestoneId = "bb2-post";
    else {
      const located = milestoneByLocation.get(area.area);
      milestoneId =
        located && milestoneIndex.get(located) > milestoneIndex.get(carry) && !located.startsWith("bb2-p") ? located : carry;
      carry = milestoneId;
    }
    if (!areaChunks[milestoneId].includes(area.area)) areaChunks[milestoneId].push(area.area);
  }

  return {
    game: "bb2",
    defaultMilestoneId: milestones[0].id,
    milestones,
    milestoneOrder: milestones.map((m) => m.id),
    milestoneLevels: Object.fromEntries(milestones.map((m) => [m.id, m.levelCap ?? 100])),
    areaChunks,
    encounters,
  };
}

// ---------------------------------------------------------------------------

function buildMoveIndex(moveById) {
  const index = {};
  for (const move of moveById.values()) {
    const slug = normalize(move.name);
    index[slug] = {
      slug,
      name: move.name,
      type: move.type,
      power: move.power,
      accuracy: move.accuracy,
      pp: move.pp,
      damageClass: move.damageClass,
      priority: move.modern?.priority ?? 0,
      description: move.modern?.description ?? "",
    };
  }
  return Object.fromEntries(Object.entries(index).sort(([left], [right]) => left.localeCompare(right)));
}

function buildAbilityOverrides(dexdata, modernAbilities) {
  const modernKeys = new Set(Object.values(modernAbilities).map((ability) => compareKey(ability.name)));
  const overrides = {};
  for (const [name, description] of Object.values(dexdata.abilities)) {
    if (modernKeys.has(compareKey(name))) continue;
    const slug = normalize(name);
    overrides[slug] = { slug, name, generation: null, effect: description ?? "" };
  }
  return overrides;
}

function mergeCustomOverrides(generated, custom) {
  const merged = { ...generated };
  for (const [key, value] of Object.entries(custom ?? {})) {
    if (key.startsWith("_")) continue;
    const current = merged[key] ?? {};
    merged[key] = {
      ...current,
      ...value,
      complete: { ...(current.complete ?? {}), ...(value.complete ?? {}) },
      learnsets: { ...(current.learnsets ?? {}), ...(value.learnsets ?? {}) },
    };
  }
  return merged;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const canonical = await readJson(path.join(REFERENCE_DIR, "pokemon-canonical.json"), null);
  const modernMoves = await readJson(path.join(REFERENCE_DIR, "moves-canonical.json"), {});
  const modernAbilities = await readJson(path.join(REFERENCE_DIR, "abilities-canonical.json"), {});
  const modernItems = await readJson(path.join(REFERENCE_DIR, "items-canonical.json"), {});
  if (!canonical) {
    throw new Error("Falta la base moderna: corre `pnpm fetch:bb2` primero.");
  }

  const html = await loadDocsHtml(args);
  const dexdata = parseDexData(html);
  const moveById = buildMoveNameResolver(dexdata, modernMoves);
  const { overrides: generated, resolvedCount } = buildRomPokemon(dexdata, canonical, moveById);
  const customPath = path.join(REFERENCE_DIR, "pokemon-overrides-custom.json");
  const custom = await readJson(customPath, null);
  if (!custom) {
    await writeJson(customPath, {
      _readme:
        "Ajustes manuales sobre la data extraída de la documentación de BB2. Mismo formato que pokemon-overrides.json (que se regenera con `pnpm extract:bb2`). complete/learnsets se fusionan campo a campo; hidden=true oculta; entry agrega una forma.",
    });
  }
  const pokemonOverrides = mergeCustomOverrides(generated, custom);

  const displayName = createDisplayNameResolver(dexdata, pokemonOverrides);
  const wildAreas = parseWildAreas(html, displayName);
  const levelCaps = parseLevelCaps(html);
  const tms = parseTms(html);
  const keyItems = parseKeyItemTable(sliceMain(html, "key-items"));
  const legendaries = parseLegendaryArticles(html, "legendaries", displayName);
  const secrets = parseLegendaryArticles(html, "secrets", displayName);
  const trainers = parseTrainers(html, displayName);

  const gifts = [...legendaries, ...secrets].map((entry) => ({
    name: entry.shiny ? `${entry.name} (Shiny)` : entry.name,
    location: entry.where,
    level: entry.level,
    notes: [entry.needs ? `Requiere: ${entry.needs}` : null, entry.trigger].filter(Boolean),
  }));
  const itemLocations = Object.values(
    [...tms.map((tm) => ({ area: tm.where, item: tm.move ? `${tm.machine} ${tm.move}` : tm.machine })),
      ...keyItems.map((item) => ({ area: item.where, item: item.name }))]
      .filter((entry) => entry.area)
      .reduce((accumulator, entry) => {
        accumulator[entry.area] ??= { area: entry.area, items: [] };
        accumulator[entry.area].items.push(entry.item);
        return accumulator;
      }, {}),
  );

  await writeJson(path.join(REFERENCE_DIR, "pokemon-overrides.json"), pokemonOverrides, { compact: true });
  await writeJson(path.join(REFERENCE_DIR, "ability-overrides.json"), buildAbilityOverrides(dexdata, modernAbilities));
  await writeJson(path.join(REFERENCE_DIR, "rom-items.json"), buildRomFormItems(pokemonOverrides, modernItems));
  await writeJson(path.join(REFERENCE_DIR, "wild-areas.json"), wildAreas);
  await writeJson(path.join(REFERENCE_DIR, "gift-pokemon.json"), gifts);
  await writeJson(path.join(REFERENCE_DIR, "trade-pokemon.json"), []);
  await writeJson(path.join(REFERENCE_DIR, "item-locations.json"), itemLocations);
  await writeJson(path.join(REFERENCE_DIR, "level-caps.json"), levelCaps);
  await writeJson(path.join(REFERENCE_DIR, "tms.json"), tms);
  await writeJson(path.join(REFERENCE_DIR, "key-items.json"), keyItems);
  await writeJson(path.join(REFERENCE_DIR, "trainers.json"), trainers, { compact: true });
  await writeJson(path.join(LOCAL_DEX_DIR, "move-index.json"), buildMoveIndex(moveById));
  const progression = buildRunProgression({ levelCaps, trainers, wildAreas });
  await writeJson(path.join(REFERENCE_DIR, "run-progression.json"), progression);
  await writeJson(path.join(LOCAL_DEX_DIR, "dex-docs.json"), {
    wildAreas,
    gifts,
    trades: [],
    itemLocations,
  });

  console.log(
    `BB2 docs: ${resolvedCount}/${dexdata.mons.length} pokémon, ${moveById.size} moves, ${wildAreas.length} zonas, ` +
      `${trainers.length} entrenadores, ${levelCaps.length} level caps, ${tms.length} MT, ${gifts.length} legendarios/secretos`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
