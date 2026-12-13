"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useBuilderStore } from "@/lib/builderStore";
import { DEFAULT_GAME_ID, GAME_COOKIE, resolveGameId, type GameId } from "@/lib/games";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function readGameCookie(): GameId {
  if (typeof document === "undefined") {
    return DEFAULT_GAME_ID;
  }
  const raw = document.cookie
    .split(";")
    .map((part) => part.trim().split("="))
    .find(([key]) => key === GAME_COOKIE)?.[1];
  return resolveGameId(raw);
}

export function writeGameCookie(game: GameId) {
  document.cookie = `${GAME_COOKIE}=${game}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
}

/**
 * Mantiene la cookie del juego alineada con la run persistida en el cliente.
 * El servidor usa esa cookie para elegir qué dex/catálogos renderizar; si no
 * coinciden, se actualiza la cookie y se pide un refresh de los RSC.
 */
export function GameSync() {
  const router = useRouter();
  const hydrated = useBuilderStore((state) => state.hydrated);
  const game = useBuilderStore((state) => state.run.game);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    const resolved = resolveGameId(game);
    if (readGameCookie() === resolved) {
      return;
    }
    writeGameCookie(resolved);
    router.refresh();
  }, [game, hydrated, router]);

  return null;
}
