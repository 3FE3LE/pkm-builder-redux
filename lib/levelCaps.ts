// Level caps por medalla. Isomórfico (los usa el cliente): se importan solo los
// juegos que los documentan; Redux no publica caps, así que no se listan.
import bb2LevelCaps from "@/data/games/bb2/reference/level-caps.json";
import type { GameId } from "@/lib/games";
import { DEFAULT_LEVEL_CAP_PREFERENCE, type LevelCapPreference } from "@/lib/runState";
import type { GameLevelCap } from "@/lib/worldDataSchema";

export type LevelCapStage = GameLevelCap & { badges: number; levelCap: number };

function onlyCapped(caps: GameLevelCap[]): LevelCapStage[] {
  return caps.filter((cap): cap is LevelCapStage => cap.badges != null && cap.levelCap != null);
}

const LEVEL_CAPS: Record<GameId, LevelCapStage[]> = {
  redux: [],
  bb2: onlyCapped(bb2LevelCaps as GameLevelCap[]),
};

export function getGameLevelCaps(game: GameId) {
  return LEVEL_CAPS[game] ?? [];
}

export function resolveLevelCapPreference(preference?: LevelCapPreference | null): LevelCapPreference {
  return { ...DEFAULT_LEVEL_CAP_PREFERENCE, ...preference };
}

/** Cap activo según la preferencia de la run, o null si está apagado o el juego no tiene caps. */
export function getActiveLevelCap(game: GameId, preference?: LevelCapPreference | null) {
  const { enabled, badges } = resolveLevelCapPreference(preference);
  if (!enabled) {
    return null;
  }
  return getGameLevelCaps(game).find((stage) => stage.badges === badges) ?? null;
}
