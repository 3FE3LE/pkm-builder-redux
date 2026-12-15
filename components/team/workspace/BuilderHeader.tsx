"use client";

import { MoonStar, Sun, Sunrise, Sunset } from "lucide-react";

import type { BuilderLocalTime } from "@/hooks/useBuilderUiState";
import type { Milestone } from "@/lib/builder";
import { getSeasonFromMonth, type RecommendationSeason } from "@/lib/domain/scoring/season";

function getSeasonLabel(season: RecommendationSeason) {
  if (season === "spring") {
    return "Primavera";
  }

  if (season === "summer") {
    return "Verano";
  }

  if (season === "autumn") {
    return "Otoño";
  }

  return "Invierno";
}

export function BuilderHeader({
  milestoneId: _milestoneId,
  milestones: _milestones,
  localTime,
}: {
  milestoneId: string;
  milestones: Milestone[];
  localTime: BuilderLocalTime;
}) {
  const season = getSeasonFromMonth(new Date().getMonth());
  const TimeIcon =
    localTime.phase === "dawn"
      ? Sunrise
      : localTime.phase === "dusk"
        ? Sunset
        : localTime.phase === "day"
          ? Sun
          : MoonStar;

  // Hora y estación solo importan para encuentros y evoluciones que dependen de ellas:
  // un indicador compacto, no el titular de la pantalla.
  return (
    <div className="mb-3 flex justify-end">
      <div
        className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-3 px-3 py-1.5 text-xs text-muted"
        title="La hora y la estación cambian encuentros y algunas evoluciones"
      >
        <TimeIcon aria-hidden className="h-4 w-4 shrink-0 text-accent" />
        <span className="pixel-face text-sm leading-none text-text tabular-nums">
          {localTime.ready ? localTime.label : "--:--"}
        </span>
        <span aria-hidden className="text-line-strong">·</span>
        <span>{localTime.period === "day" ? "De día" : "De noche"}</span>
        <span aria-hidden className="text-line-strong">·</span>
        <span>{getSeasonLabel(season)}</span>
      </div>
    </div>
  );
}
