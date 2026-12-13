"use client";

import { createContext, useContext, type ReactNode } from "react";

import { DEFAULT_GAME_ID, getGameConfig, resolveGameId, type GameId } from "@/lib/games";

const ActiveGameContext = createContext<GameId>(DEFAULT_GAME_ID);

/** Juego con el que el servidor renderizó la página (data de la dex, catálogos, etc.). */
export function ActiveGameProvider({ game, children }: { game?: GameId | null; children: ReactNode }) {
  return <ActiveGameContext.Provider value={resolveGameId(game)}>{children}</ActiveGameContext.Provider>;
}

export function useActiveGame() {
  return useContext(ActiveGameContext);
}

export function useActiveGameConfig() {
  return getGameConfig(useActiveGame());
}
