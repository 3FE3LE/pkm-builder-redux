import { existsSync, readFileSync } from "node:fs";

import { DEFAULT_GAME_ID, getGameConfig, type GameId } from "@/lib/games";
import type { RunProgression } from "@/lib/runEncounters";
import type {
  GameLevelCap,
  GameMachine,
  GameTrainer,
  WorldArea,
  WorldData,
  WorldGift,
  WorldItemLocation,
  WorldTrade,
} from "@/lib/worldDataSchema";
import { resolveDataPath } from "@/lib/dataPaths";

function readReferenceArray<T>(game: GameId, fileName: string): T[] {
  const filePath = resolveDataPath(getGameConfig(game).files.referenceDir, fileName);
  if (!existsSync(filePath)) {
    return [];
  }
  return JSON.parse(readFileSync(filePath, "utf8")) as T[];
}

export function getWorldData(game: GameId = DEFAULT_GAME_ID): WorldData {
  return {
    gifts: readReferenceArray<WorldGift>(game, "gift-pokemon.json"),
    trades: readReferenceArray<WorldTrade>(game, "trade-pokemon.json"),
    items: readReferenceArray<WorldItemLocation>(game, "item-locations.json"),
    wildAreas: readReferenceArray<WorldArea>(game, "wild-areas.json"),
  };
}

/** Level caps por medalla (vacío si el juego no los documenta, p. ej. Redux). */
export function getLevelCaps(game: GameId = DEFAULT_GAME_ID): GameLevelCap[] {
  return readReferenceArray<GameLevelCap>(game, "level-caps.json");
}

/** Entrenadores con sus equipos por modo/starter (vacío si el juego no los documenta). */
export function getTrainers(game: GameId = DEFAULT_GAME_ID): GameTrainer[] {
  return readReferenceArray<GameTrainer>(game, "trainers.json");
}

/** MT/MO nuevas y dónde conseguirlas. */
export function getMachines(game: GameId = DEFAULT_GAME_ID): GameMachine[] {
  return readReferenceArray<GameMachine>(game, "tms.json");
}

/** Progresión generada (BB2). Redux devuelve null y usa la progresión escrita a mano. */
export function getRunProgression(game: GameId = DEFAULT_GAME_ID): RunProgression | null {
  const filePath = resolveDataPath(getGameConfig(game).files.referenceDir, "run-progression.json");
  if (game === DEFAULT_GAME_ID || !existsSync(filePath)) {
    return null;
  }
  return JSON.parse(readFileSync(filePath, "utf8")) as RunProgression;
}
