"use client";

import { TriangleAlert } from "lucide-react";

import { useBuilderStore } from "@/lib/builderStore";
import { getActiveLevelCap } from "@/lib/levelCaps";

/** Aviso cuando el nivel supera el level cap elegido en Settings. */
export function LevelCapNotice({ level }: { level: number }) {
  const game = useBuilderStore((state) => state.run.game);
  const preference = useBuilderStore((state) => state.run.preferences.levelCap);
  const cap = getActiveLevelCap(game, preference);
  if (!cap || level <= cap.levelCap) {
    return null;
  }
  return (
    <p className="mt-2 flex items-center gap-1.5 text-xs text-warning" role="status">
      <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
      Supera el level cap Lv {cap.levelCap} ({cap.stage}
      {cap.nextBoss ? `, hasta ${cap.nextBoss}` : ""}).
    </p>
  );
}
