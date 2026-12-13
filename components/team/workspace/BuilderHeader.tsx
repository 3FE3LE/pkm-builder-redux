"use client";

import { MoonStar, Sun, Sunrise, Sunset } from "lucide-react";

import type { BuilderLocalTime } from "@/hooks/useBuilderUiState";
import type { Milestone } from "@/lib/builder";

export function BuilderHeader({
  milestoneId: _milestoneId,
  milestones: _milestones,
  localTime,
}: {
  milestoneId: string;
  milestones: Milestone[];
  localTime: BuilderLocalTime;
}) {
  const TimeIcon =
    localTime.phase === "dawn"
      ? Sunrise
      : localTime.phase === "dusk"
        ? Sunset
        : localTime.phase === "day"
          ? Sun
          : MoonStar;

  return (
    <div className="mb-3 flex justify-center">
      <div className="inline-flex w-full min-w-0 items-center justify-center gap-2 px-1 py-1 sm:gap-3 lg:w-auto">
        <TimeIcon className="h-8 w-8 shrink-0 text-accent sm:h-10 sm:w-10" />
        <div className="min-w-0 text-center">
          <div className="display-face text-[12px] uppercase tracking-[0.18em] text-accent">
            {localTime.period === "day" ? "De día" : "De noche"}
          </div>
          <div className="pixel-face text-[2rem] leading-none tracking-[0.14em] font-normal text-text sm:text-[2.6rem] lg:text-[3rem]">
            {localTime.ready ? localTime.label : "SYNC..."}
          </div>
        </div>
      </div>
    </div>
  );
}
