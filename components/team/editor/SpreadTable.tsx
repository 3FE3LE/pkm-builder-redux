"use client";

import clsx from "clsx";
import { useState, type KeyboardEvent } from "react";

import { statKeys } from "@/lib/builderForm";

type StatKey = (typeof statKeys)[number];
type Spread = Record<StatKey, number>;

const spreadPresetButtonClassName =
  "touch-manipulation rounded-lg border border-line bg-surface-3 px-2 py-1 text-xs text-text transition-colors duration-150 ease-out disabled:opacity-40 [@media(hover:hover)]:hover:bg-surface-6";

export const MAX_IV = 31;
export const MAX_EV = 252;
export const MAX_TOTAL_EVS = 510;

const STAT_LABELS: Record<StatKey, string> = {
  hp: "HP",
  atk: "Atk",
  def: "Def",
  spa: "SpA",
  spd: "SpD",
  spe: "Spe",
};

// Como en los juegos (y en el radar): rojo = la naturaleza sube la stat, azul = la baja.

/** Limita un EV a 0-252 y a lo que queda del total de 510. */
export function clampEv(evs: Partial<Spread>, key: StatKey, next: number) {
  const otherTotal = statKeys.reduce((sum, statKey) => sum + (statKey === key ? 0 : Number(evs[statKey] ?? 0)), 0);
  return Math.max(0, Math.min(Math.round(next), MAX_EV, MAX_TOTAL_EVS - otherTotal));
}

export function clampIv(next: number) {
  return Math.max(0, Math.min(Math.round(next), MAX_IV));
}

/**
 * Campo numérico compacto: se puede vaciar y reescribir sin que salte a 0 a mitad de camino.
 * Confirma al salir o con Enter; las flechas suben/bajan `step` (Shift: ×10) y confirman al momento.
 */
function SpreadNumberField({
  value,
  max,
  step,
  label,
  invalid,
  onCommit,
}: {
  value: number;
  max: number;
  step: number;
  label: string;
  invalid?: boolean;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) {
      return;
    }
    const parsed = Number.parseInt(draft, 10);
    onCommit(Number.isFinite(parsed) ? parsed : 0);
    setDraft(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      commit();
      event.currentTarget.blur();
      return;
    }
    if (event.key === "Escape") {
      setDraft(null);
      event.currentTarget.blur();
      return;
    }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const base = draft === null ? value : Number.parseInt(draft, 10) || 0;
      const delta = (event.shiftKey ? step * 10 : step) * (event.key === "ArrowUp" ? 1 : -1);
      setDraft(null);
      onCommit(base + delta);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      enterKeyHint="done"
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={draft ?? String(value)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setDraft(event.target.value.replace(/\D/g, "").slice(0, String(max).length))}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      className={clsx(
        "mono-face h-8 w-11 rounded-lg border bg-surface-2 text-center text-sm tabular-nums text-text outline-none transition-colors focus:border-accent-line",
        invalid ? "border-danger-line" : "border-line",
      )}
    />
  );
}

/**
 * Barra de EV: mientras se arrastra solo cambia el borrador local; el miembro se actualiza al soltar,
 * para no recalcular todo el análisis del equipo en cada paso.
 */
function EvSlider({
  value,
  label,
  onCommit,
}: {
  value: number;
  label: string;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const displayed = draft ?? value;

  const commit = () => {
    if (draft === null) {
      return;
    }
    onCommit(draft);
    setDraft(null);
  };

  return (
    <input
      type="range"
      min={0}
      max={MAX_EV}
      step={4}
      value={displayed}
      aria-label={label}
      onChange={(event) => setDraft(Number(event.target.value))}
      onPointerUp={commit}
      onKeyUp={commit}
      onBlur={commit}
      className="h-2 w-full min-w-0 cursor-pointer accent-accent"
      style={{ touchAction: "pan-y" }}
    />
  );
}

export function SpreadTable({
  baseStats,
  finalStats,
  natureEffect,
  ivs,
  evs,
  getIssue,
  onChangeIvs,
  onChangeEvs,
}: {
  baseStats?: Partial<Spread> | null;
  finalStats?: Partial<Spread> | null;
  natureEffect: { up?: string; down?: string };
  ivs: Partial<Spread>;
  evs: Partial<Spread>;
  getIssue: (path: string) => string | undefined;
  onChangeIvs: (updater: (current: Spread) => Spread) => void;
  onChangeEvs: (updater: (current: Spread) => Spread) => void;
}) {
  const totalEvs = statKeys.reduce((sum, key) => sum + Number(evs[key] ?? 0), 0);
  const remainingEvs = Math.max(0, MAX_TOTAL_EVS - totalEvs);
  const evError = getIssue("evs");
  const allIvs = (value: number) => onChangeIvs(() => Object.fromEntries(statKeys.map((key) => [key, value])) as Spread);

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="display-face text-accent">EV</span>
            <span className="mono-face whitespace-nowrap tabular-nums text-muted">
              <span className={clsx(totalEvs > MAX_TOTAL_EVS ? "text-danger" : "text-text")}>{totalEvs}</span>/{MAX_TOTAL_EVS}
              {remainingEvs ? ` · quedan ${remainingEvs}` : ""}
            </span>
          </div>
          <div
            className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3"
            role="progressbar"
            aria-label="EV usados"
            aria-valuemin={0}
            aria-valuemax={MAX_TOTAL_EVS}
            aria-valuenow={totalEvs}
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-200 ease-out"
              style={{ width: `${Math.min(100, (totalEvs / MAX_TOTAL_EVS) * 100)}%` }}
            />
          </div>
        </div>
        <div className="flex justify-end gap-1.5">
          <button type="button" className={spreadPresetButtonClassName} onClick={() => allIvs(MAX_IV)}>
            IV 31
          </button>
          <button type="button" className={spreadPresetButtonClassName} onClick={() => allIvs(0)}>
            IV 0
          </button>
          <button
            type="button"
            className={spreadPresetButtonClassName}
            disabled={totalEvs === 0}
            onClick={() => onChangeEvs(() => Object.fromEntries(statKeys.map((key) => [key, 0])) as Spread)}
          >
            Limpiar EV
          </button>
        </div>
      </div>
      {evError ? <p className="text-sm text-danger">{evError}</p> : null}

      <div role="table" aria-label="IV y EV por stat" className="space-y-1">
        <div
          role="row"
          className="micro-label grid grid-cols-[2.5rem_2.75rem_minmax(0,1fr)_2.75rem_2.75rem] items-center gap-2 px-1 text-muted sm:grid-cols-[2.5rem_2.5rem_2.75rem_minmax(0,1fr)_2.75rem_3rem]"
        >
          <span role="columnheader">Stat</span>
          <span role="columnheader" className="hidden text-right sm:block">
            Base
          </span>
          <span role="columnheader" className="text-center">
            IV
          </span>
          <span role="columnheader">EV</span>
          <span role="columnheader" className="sr-only">
            EV exacto
          </span>
          <span role="columnheader" className="text-right">
            Total
          </span>
        </div>
        {statKeys.map((key) => {
          const tone = natureEffect.up === key ? "up" : natureEffect.down === key ? "down" : null;
          const ivIssue = getIssue(`ivs.${key}`);
          const evIssue = getIssue(`evs.${key}`);
          const ev = Number(evs[key] ?? 0);
          return (
            <div key={key} role="row" className="space-y-0.5">
              <div className="grid grid-cols-[2.5rem_2.75rem_minmax(0,1fr)_2.75rem_2.75rem] items-center gap-2 rounded-xl px-1 py-0.5 sm:grid-cols-[2.5rem_2.5rem_2.75rem_minmax(0,1fr)_2.75rem_3rem]">
                <span
                  role="rowheader"
                  className={clsx(
                    "display-face text-xs",
                    tone === "up" ? "text-danger" : tone === "down" ? "text-info" : "text-text",
                  )}
                  title={tone === "up" ? "La naturaleza sube esta stat" : tone === "down" ? "La naturaleza baja esta stat" : undefined}
                >
                  {STAT_LABELS[key]}
                  {tone === "up" ? " ↑" : tone === "down" ? " ↓" : ""}
                </span>
                <span role="cell" className="mono-face hidden text-right text-xs tabular-nums text-muted sm:block">
                  {baseStats?.[key] ?? "—"}
                </span>
                <span role="cell" className="flex justify-center">
                  <SpreadNumberField
                    value={Number(ivs[key] ?? 0)}
                    max={MAX_IV}
                    step={1}
                    label={`IV de ${STAT_LABELS[key]}`}
                    invalid={Boolean(ivIssue)}
                    onCommit={(next) => onChangeIvs((current) => ({ ...current, [key]: clampIv(next) }))}
                  />
                </span>
                <span role="cell" className="flex min-w-0 items-center">
                  <EvSlider
                    value={ev}
                    label={`EV de ${STAT_LABELS[key]}`}
                    onCommit={(next) => onChangeEvs((current) => ({ ...current, [key]: clampEv(current, key, next) }))}
                  />
                </span>
                <span role="cell" className="flex justify-center">
                  <SpreadNumberField
                    value={ev}
                    max={MAX_EV}
                    step={4}
                    label={`EV exacto de ${STAT_LABELS[key]}`}
                    invalid={Boolean(evIssue)}
                    onCommit={(next) => onChangeEvs((current) => ({ ...current, [key]: clampEv(current, key, next) }))}
                  />
                </span>
                <span
                  role="cell"
                  className={clsx(
                    "mono-face text-right text-sm tabular-nums",
                    tone === "up" ? "text-danger" : tone === "down" ? "text-info" : "text-text",
                  )}
                >
                  {finalStats?.[key] ?? "—"}
                </span>
              </div>
              {ivIssue || evIssue ? (
                <p className="px-1 text-xs text-danger">{[ivIssue, evIssue].filter(Boolean).join(" · ")}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
