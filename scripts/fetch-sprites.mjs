// Descarga un único estilo de sprite para toda la app: pixel art estático estilo Black/White.
//
// - Gen 1-5 son los sprites originales de BW; Gen 6+ y las formas modernas (megas, regionales,
//   Gigamax…) vienen del Smogon Sprite Project, que sigue el mismo estilo. Se sirven desde
//   play.pokemonshowdown.com/sprites/gen5 (estáticos; no los modelos 3D animados).
// - Se guardan en public/sprites/pokemon con la clave que usa la app (normalizeName del nombre),
//   así el cliente arma la URL sin manifiesto: /sprites/pokemon/<clave>.png y shiny/<clave>.png.
// - dex/<número>.png es el respaldo por número de Pokédex para nombres que no estén en los datos.
//
//   node scripts/fetch-sprites.mjs [--force]
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import path from "node:path";

import { parseExportedLiteral } from "./lib/parse-js-literal.mjs";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "sprites", "pokemon");
const SHOWDOWN_POKEDEX = path.join(ROOT, "data", "games", "bb2", ".cache", "showdown", "master", "data", "pokedex.ts");
const SPRITE_BASE = "https://play.pokemonshowdown.com/sprites";
const CONCURRENCY = 4;
const force = process.argv.includes("--force");

/** Igual que normalizeName en lib/domain/names.ts. */
function normalizeName(input) {
  return String(input ?? "")
    .trim()
    .toLowerCase()
    .replace(/♀/g, "-f")
    .replace(/♂/g, "-m")
    .replace(/['’.:]/g, "")
    .replace(/\s+/g, "-");
}

const toId = (value) => String(value).toLowerCase().replace(/♀/g, "f").replace(/♂/g, "m").replace(/[^a-z0-9]/g, "");

async function readJson(relative) {
  return JSON.parse(await readFile(path.join(ROOT, relative), "utf8"));
}

/** Todos los nombres de Pokémon que la app puede mostrar, en ambas partidas. */
async function collectNames() {
  const names = new Map();
  const add = (name, dex) => {
    if (!name) return;
    const key = normalizeName(name);
    if (!names.has(key)) names.set(key, { name, dex });
  };

  for (const file of ["data/reference/pokemon-canonical-gen5.json", "data/games/bb2/reference/pokemon-canonical.json"]) {
    for (const entry of Object.values(await readJson(file))) add(entry.name, entry.dex ?? entry.id);
  }
  for (const [key, override] of Object.entries(await readJson("data/games/bb2/reference/pokemon-overrides.json"))) {
    if (override?.entry) add(override.entry.name ?? key, override.entry.dex ?? override.entry.id);
  }
  for (const file of ["data/local-dex/species-list.json", "data/games/bb2/local-dex/species-list.json"]) {
    for (const entry of await readJson(file)) add(entry.name, entry.dex);
  }
  const localIndex = await readJson("data/local-dex/pokemon-index.json");
  for (const [key, entry] of Object.entries(localIndex)) {
    add(entry?.name, entry?.dex ?? entry?.id);
    if (entry?.name && !names.has(key)) names.set(key, { name: entry.name, dex: entry.dex ?? entry.id });
  }
  // Formas sintéticas de Redux (lib/localDex.ts y lib/domain/names.ts).
  for (const file of ["lib/localDex.ts", "lib/domain/names.ts"]) {
    const source = await readFile(path.join(ROOT, file), "utf8");
    for (const [, key] of source.matchAll(/"([a-z]+(?:-[a-z]+)+)":\s*(?:\{|10\d{3})/g)) {
      if (!names.has(key)) names.set(key, { name: key, dex: undefined });
    }
  }
  return names;
}

/** Nombre de la app → id de sprite de Showdown (base + "-" + forma). */
function buildResolver(pokedex) {
  const spriteIdById = new Map();
  for (const [id, entry] of Object.entries(pokedex)) {
    if (!entry?.name || typeof entry.num !== "number" || entry.num <= 0) continue;
    spriteIdById.set(id, { spriteId: entry.forme ? `${toId(entry.baseSpecies)}-${toId(entry.forme)}` : toId(entry.name), num: entry.num });
    spriteIdById.set(toId(entry.name), spriteIdById.get(id));
  }
  return (name) => {
    let candidate = name;
    // "Urshifu-Gmax-Rapid-Strike" → "Urshifu-Rapid-Strike-Gmax", como lo nombra Showdown.
    candidate = candidate.replace(/^(.+?)-Gmax-(.+)$/i, "$1-$2-Gmax");
    const direct = spriteIdById.get(toId(candidate));
    if (direct) return direct;
    // Formas por defecto ("Deoxys Normal", "Giratina Altered") y sufijos sin sprite propio:
    // se quitan segmentos del final hasta dar con uno.
    const parts = candidate.split(/[\s-]+/);
    while (parts.length > 1) {
      parts.pop();
      const match = spriteIdById.get(toId(parts.join(" ")));
      if (match) return match;
    }
    return null;
  };
}

async function download(url, target) {
  if (!force && existsSync(target)) return "cached";
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.status === 404) return "missing";
      if (!response.ok) throw new Error(`${url} -> ${response.status}`);
      await writeFile(target, Buffer.from(await response.arrayBuffer()));
      return "downloaded";
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 500));
    }
  }
  return "missing";
}

async function runPool(items, worker) {
  let index = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (index < items.length) {
        const item = items[index++];
        await worker(item);
      }
    }),
  );
}

async function main() {
  const pokedex = parseExportedLiteral(await readFile(SHOWDOWN_POKEDEX, "utf8"));
  const resolve = buildResolver(pokedex);
  const names = await collectNames();
  await mkdir(path.join(OUT_DIR, "shiny"), { recursive: true });
  await mkdir(path.join(OUT_DIR, "dex"), { recursive: true });

  // Un sprite por id de Showdown; las claves de la app que comparten id se copian.
  const keysBySpriteId = new Map();
  const unresolved = [];
  const baseByDex = new Map();
  for (const [key, { name }] of names) {
    const resolved = resolve(name);
    if (!resolved) {
      unresolved.push(`${key} (${name})`);
      continue;
    }
    keysBySpriteId.set(resolved.spriteId, [...(keysBySpriteId.get(resolved.spriteId) ?? []), key]);
    if (!resolved.spriteId.includes("-") || !baseByDex.has(resolved.num)) {
      if (!resolved.spriteId.includes("-")) baseByDex.set(resolved.num, resolved.spriteId);
    }
  }

  const stats = { downloaded: 0, cached: 0, missing: [] };
  // Primero las especies base, para que las formas sin sprite puedan copiarlas.
  const ordered = [...keysBySpriteId.entries()].sort(([left], [right]) => Number(left.includes("-")) - Number(right.includes("-")));
  await runPool(ordered, async ([spriteId, keys]) => {
    for (const [folder, sub] of [["gen5", ""], ["gen5-shiny", "shiny"]]) {
      const [firstKey, ...restKeys] = keys;
      const target = path.join(OUT_DIR, sub, `${firstKey}.png`);
      const result = await download(`${SPRITE_BASE}/${folder}/${spriteId}.png`, target);
      if (result === "missing") {
        // Formas sin sprite en este estilo (megas nuevas, etc.): se usa el de la especie base,
        // copiado con el nombre de la forma para que la app no tenga que resolver nada.
        const baseKey = keysBySpriteId.get(spriteId.split("-")[0])?.[0];
        const baseFile = baseKey && path.join(OUT_DIR, sub, `${baseKey}.png`);
        if (baseFile && existsSync(baseFile)) {
          for (const key of keys) await copyFile(baseFile, path.join(OUT_DIR, sub, `${key}.png`));
          stats.missing.push(`${folder}/${spriteId} (usa ${baseKey})`);
        } else {
          stats.missing.push(`${folder}/${spriteId} (sin respaldo)`);
        }
        continue;
      }
      stats[result] += 1;
      for (const key of restKeys) await copyFile(target, path.join(OUT_DIR, sub, `${key}.png`));
    }
  });

  for (const [num, spriteId] of baseByDex) {
    const key = keysBySpriteId.get(spriteId)?.[0];
    const source = key && path.join(OUT_DIR, `${key}.png`);
    if (source && existsSync(source)) await copyFile(source, path.join(OUT_DIR, "dex", `${num}.png`));
  }

  console.log(
    `${keysBySpriteId.size} sprites (${stats.downloaded} descargados, ${stats.cached} ya estaban), ` +
      `${names.size} claves, ${baseByDex.size} respaldos por número.`,
  );
  if (stats.missing.length) console.log(`Sin sprite en Showdown (${stats.missing.length}): ${stats.missing.join(", ")}`);
  if (unresolved.length) console.log(`Nombres sin resolver (${unresolved.length}): ${unresolved.join(", ")}`);
}

await main();
