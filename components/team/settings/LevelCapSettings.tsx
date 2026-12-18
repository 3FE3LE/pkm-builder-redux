"use client";

import clsx from "clsx";

import { Switch } from "@/components/ui/Switch";
import { useBuilderStore } from "@/lib/builderStore";
import { getGameLevelCaps, resolveLevelCapPreference } from "@/lib/levelCaps";

/** Level cap por medallas: solo aparece si el juego activo documenta caps (BB2). */
export function LevelCapSettings() {
  const game = useBuilderStore((state) => state.run.game);
  const preference = resolveLevelCapPreference(useBuilderStore((state) => state.run.preferences.levelCap));
  const setLevelCapPreference = useBuilderStore((state) => state.setLevelCapPreference);
  const stages = getGameLevelCaps(game);
  if (!stages.length) {
    return null;
  }

  return (
    <div className="mb-5 px-1 py-1">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="display-face text-base text-accent">Level cap</p>
          <p className="mt-1 text-sm text-muted">
            Avisa en el editor cuando un Pokémon supera el cap de tus medallas actuales.
          </p>
        </div>
        <Switch
          checked={preference.enabled}
          onCheckedChange={(enabled) => setLevelCapPreference({ enabled })}
          aria-label="Avisar al superar el level cap"
        />
      </div>
      {preference.enabled ? (
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Medallas">
          {stages.map((stage) => {
            const active = stage.badges === preference.badges;
            return (
              <button
                key={stage.badges}
                type="button"
                role="radio"
                aria-checked={active}
                title={stage.nextBoss ? `Hasta ${stage.nextBoss}` : undefined}
                onClick={() => setLevelCapPreference({ badges: stage.badges })}
                className={clsx(
                  "rounded-[0.75rem] border px-2.5 py-1.5 text-left transition",
                  active
                    ? "border-primary-line bg-primary-fill text-text"
                    : "border-line-soft bg-surface-2 text-muted hover:border-line hover:bg-surface-3 hover:text-text",
                )}
              >
                <span className="display-face block text-[11px]">
                  {stage.badges === 0 ? "Sin medallas" : `${stage.badges} med.`}
                </span>
                <span className="block text-xs">Lv {stage.levelCap}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
