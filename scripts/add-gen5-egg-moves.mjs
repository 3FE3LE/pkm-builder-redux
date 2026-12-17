// Añade los movimientos huevo de Gen 5 (Black 2 / White 2) a los learnsets canónicos de Redux.
//
// PokeAPI (fetch-pokemon-learnsets-gen5.mjs) solo trae nivel, MT y tutor. Los huevo salen de los
// learnsets de Showdown ya descargados (fuentes "5E"). Solo la primera fase de cada línea los lista;
// la app los hereda a las evoluciones al construir el índice (lib/localDex.ts).
//
//   node scripts/add-gen5-egg-moves.mjs [--cache-dir data/games/bb2/.cache/showdown/master]
//
// Si falta el caché, generarlo con: node scripts/fetch-showdown-modern.mjs
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { parseExportedLiteral } from "./lib/parse-js-literal.mjs";

const ROOT = process.cwd();
const LEARNSETS_PATH = path.join(ROOT, "data", "reference", "pokemon-canonical-learnsets-gen5.json");

function parseArgs(argv) {
  const args = { cacheDir: path.join(ROOT, "data", "games", "bb2", ".cache", "showdown", "master") };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--cache-dir") {
      args.cacheDir = path.resolve(ROOT, argv[++index]);
    }
  }
  return args;
}

const toId = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, "");

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const learnsets = parseExportedLiteral(await readFile(path.join(args.cacheDir, "data", "learnsets.ts"), "utf8"));
  const moves = parseExportedLiteral(await readFile(path.join(args.cacheDir, "data", "moves.ts"), "utf8"));
  const canonical = JSON.parse(await readFile(LEARNSETS_PATH, "utf8"));

  let withEggs = 0;
  for (const [slug, entry] of Object.entries(canonical)) {
    const learnset = learnsets[toId(slug)]?.learnset ?? {};
    const eggMoves = Object.entries(learnset)
      .filter(([, sources]) => sources.includes("5E"))
      .map(([moveId]) => moves[moveId]?.name)
      .filter(Boolean)
      .sort((left, right) => left.localeCompare(right));
    if (eggMoves.length) {
      entry.eggMoves = eggMoves;
      withEggs += 1;
    } else {
      delete entry.eggMoves;
    }
  }

  await writeFile(LEARNSETS_PATH, `${JSON.stringify(canonical, null, 2)}\n`);
  console.log(`Movimientos huevo de Gen 5 en ${withEggs} de ${Object.keys(canonical).length} especies.`);
}

await main();
