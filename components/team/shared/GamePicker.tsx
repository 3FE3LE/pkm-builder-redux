"use client";

import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { useBuilderStore } from "@/lib/builderStore";
import { GAME_IDS, GAMES, resolveGameId, type GameId } from "@/lib/games";

/**
 * Selector del juego/ROM de la run. Cambiar de juego guarda la run actual y
 * retoma (o crea) la del otro juego; GameSync actualiza la cookie y refresca la data.
 */
export function GamePicker({
  className,
  showParkedHint = false,
}: {
  className?: string;
  showParkedHint?: boolean;
}) {
  const game = resolveGameId(useBuilderStore((state) => state.run.game));
  const parkedRuns = useBuilderStore((state) => state.parkedRuns);
  const switchGame = useBuilderStore((state) => state.switchGame);
  const otherParked = GAME_IDS.filter((id) => id !== game && parkedRuns?.[id]?.started);

  return (
    <div className={className}>
      <SegmentedControl role="radiogroup" aria-label="Juego" className="w-fit max-w-full flex-wrap">
        {GAME_IDS.map((id: GameId) => (
          <SegmentedControlItem
            key={id}
            role="radio"
            aria-checked={game === id}
            active={game === id}
            onClick={() => switchGame(id)}
          >
            {GAMES[id].fullName}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      {showParkedHint && otherParked.length ? (
        <p className="mt-2 text-xs text-muted">
          {otherParked.map((id) => `Tu run de ${GAMES[id].shortName} queda guardada.`).join(" ")}
        </p>
      ) : null}
    </div>
  );
}
