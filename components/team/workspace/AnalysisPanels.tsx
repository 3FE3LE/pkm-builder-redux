"use client";

import { TypeBadge } from "@/components/BuilderShared";
import { CoverageBadge, StatBar, StatScaleLegend } from "@/components/team/UI";
import clsx from "clsx";

const analysisPanelShellClassName = "rounded-2xl p-3 sm:p-4";
const analysisPanelTitleClassName = "display-face text-sm text-accent";
const analysisPanelDescriptionClassName = "mt-1 text-sm text-muted";
const analysisPillClassName = "rounded-xl border border-line bg-surface-2 px-3 py-2";
const analysisPillEyebrowClassName = "display-face micro-label text-muted";
const analysisPillAccentEyebrowClassName = "display-face micro-label text-accent";
const analysisScoreCardClassName = "rounded-lg border border-accent-line px-3 py-2 text-right";
const analysisScoreStateClassName = "display-face micro-label-wide text-muted";

type CoverageEntry = {
  defenseType: string;
  bucket: "x0" | "x0.25" | "x0.5" | "x1" | "x2" | "x4";
};

type DefensiveSections = ReturnType<typeof import("@/lib/teamAnalysis").buildDefensiveSections>;
type CheckpointRisk = ReturnType<typeof import("@/lib/domain/checkpointScoring").buildCheckpointRiskSnapshot>;

export function TeamAverageStatsPanel({
  averageStats,
}: {
  averageStats: ReturnType<typeof import("@/lib/teamAnalysis").buildAverageStats> | null;
}) {
  return (
    <div className={analysisPanelShellClassName}>
      <div className="flex items-center justify-between gap-3">
        <p className={analysisPanelTitleClassName}>Promedio del equipo</p>
        {averageStats ? (
          <span className="display-face text-xs text-muted">
            BST promedio <span className="mono-face ml-2 text-accent">{averageStats.bst}</span>
          </span>
        ) : null}
      </div>
      {averageStats ? (
        <div className="mt-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <StatBar label="HP promedio" value={averageStats.hp} />
            <StatBar label="Atk promedio" value={averageStats.atk} />
            <StatBar label="Def promedio" value={averageStats.def} />
            <StatBar label="SpA promedio" value={averageStats.spa} />
            <StatBar label="SpD promedio" value={averageStats.spd} />
            <StatBar label="Spe promedio" value={averageStats.spe} />
          </div>
          <StatScaleLegend className="mt-3" />
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">
          Completa especies válidas para calcular promedios.
        </p>
      )}
    </div>
  );
}

export function CoveragePanel({
  coveredCoverage,
  uncoveredCoverage,
}: {
  coveredCoverage: CoverageEntry[];
  uncoveredCoverage: CoverageEntry[];
}) {
  return (
    <div className={analysisPanelShellClassName}>
      <p className={analysisPanelTitleClassName}>Cobertura ofensiva</p>
      <p className={analysisPanelDescriptionClassName}>
        Cada tipo se marca con el mejor multiplicador que consigue tu moveset actual.
      </p>
      <div className="mt-3 space-y-3">
        <CompactBadgeRow
          title="Cubiertos"
          emptyLabel="Todavía no hay cobertura super efectiva clara."
          items={coveredCoverage.map((entry) => (
            <CoverageBadge
              key={entry.defenseType}
              type={entry.defenseType}
              label={entry.defenseType}
              bucket={entry.bucket}
            />
          ))}
        />
        <CompactBadgeRow
          title="Sin cubrir"
          emptyLabel={
            coveredCoverage.length
              ? "Ninguno: tu moveset golpea bien a todos los tipos."
              : "Agrega movimientos para calcular la cobertura."
          }
          items={uncoveredCoverage.map((entry) => (
            <CoverageBadge
              key={entry.defenseType}
              type={entry.defenseType}
              label={entry.defenseType}
              bucket={entry.bucket}
              compact
            />
          ))}
        />
      </div>
    </div>
  );
}

export function DefensiveThreatsPanel({
  defensiveSections,
}: {
  defensiveSections: DefensiveSections;
}) {
  const weakItems = defensiveSections.netWeak;
  const resistItems = defensiveSections.netResist;
  const immuneItems = defensiveSections.netImmune;

  return (
    <div className={analysisPanelShellClassName}>
      <p className={analysisPanelTitleClassName}>Amenazas defensivas</p>
      <p className={analysisPanelDescriptionClassName}>
        Balance neto por tipo: resistencias menos debilidades. Si el resultado queda en cero, ese tipo se omite por estar compensado.
      </p>
      <div className="mt-3 space-y-3">
        <CompactBadgeRow
          title="Debil"
          emptyLabel="No aparece una amenaza defensiva clara por tipos en el equipo actual."
          items={weakItems.map((item) => (
            <TypeBadge
              key={item.attackType}
              type={item.attackType}
              emphasis={item.severe ? "danger" : "normal"}
              trailing={item.count}
            />
          ))}
        />
        <CompactBadgeRow
          title="Resiste"
          emptyLabel="Todavía no aparece una defensa tipada clara."
          items={resistItems.map((item) => (
            <TypeBadge
              key={item.attackType}
              type={item.attackType}
              emphasis="positive"
              trailing={item.count}
            />
          ))}
        />
        <CompactBadgeRow
          title="Inmunidad"
          emptyLabel="Todavía no aparece una inmunidad tipada clara."
          items={immuneItems.map((item) => (
            <TypeBadge
              key={item.attackType}
              type={item.attackType}
              emphasis="positive"
              trailing={item.count}
            />
          ))}
        />
      </div>
    </div>
  );
}

export function TeamRosterReadingPanel({
  checkpointRisk,
}: {
  checkpointRisk: CheckpointRisk;
}) {
  const riskState =
    checkpointRisk.totalRisk >= 7
      ? "friccion alta"
      : checkpointRisk.totalRisk >= 4.5
        ? "friccion media"
        : "friccion baja";

  return (
    <div className={analysisPanelShellClassName}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={analysisPanelTitleClassName}>Lectura del roster</p>
          <p className={analysisPanelDescriptionClassName}>
            Resumen estructural del equipo actual, sin mezclarlo con decisiones concretas del siguiente checkpoint.
          </p>
        </div>
        <div className={analysisScoreCardClassName}>
          <p className="mono-face text-lg text-accent-soft">{checkpointRisk.totalRisk.toFixed(1)} / 10</p>
          <p className={analysisScoreStateClassName}>{riskState}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        La fricción total es mejor cuanto más baja; cada área de abajo es mejor cuanto más alta.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <ReadingPill label="Ataque" value={checkpointRisk.offense.score} summary={checkpointRisk.offense.summary} />
        <ReadingPill label="Aguante" value={checkpointRisk.defense.score} summary={checkpointRisk.defense.summary} />
        <ReadingPill label="Velocidad" value={checkpointRisk.speed.score} summary={checkpointRisk.speed.summary} />
        <ReadingPill label="Roles" value={checkpointRisk.roles.score} summary={checkpointRisk.roles.summary} />
        <ReadingPill label="Consistencia" value={checkpointRisk.consistency.score} summary={checkpointRisk.consistency.summary} />
      </div>
      <div className="mt-3 space-y-1.5">
        {checkpointRisk.notes.slice(0, 3).map((note) => (
          <p key={note} className="text-sm text-muted">
            {note}
          </p>
        ))}
      </div>
    </div>
  );
}

function StatMicroCard({
  label,
  value,
  wide = false,
}: {
  label: string;
  value: number;
  wide?: boolean;
}) {
  return (
    <div
      className={clsx(
        analysisPillClassName,
        wide && "sm:col-span-2 xl:col-span-3"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={analysisPillEyebrowClassName}>{label}</span>
        <span className="mono-face text-base text-accent">{value}</span>
      </div>
    </div>
  );
}

function CompactBadgeRow({
  title,
  items,
  emptyLabel = "Sin datos.",
}: {
  title: string;
  items: React.ReactNode[];
  emptyLabel?: string;
}) {
  return (
    <div>
      <p className={clsx("mb-2", analysisPillAccentEyebrowClassName)}>{title}</p>
      <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
        {items.length ? items : <span className="col-span-4 text-sm text-muted">{emptyLabel}</span>}
      </div>
    </div>
  );
}

function ReadingPill({
  label,
  value,
  summary,
}: {
  label: string;
  value: number;
  summary: string;
}) {
  const tone =
    value >= 8 ? "text-accent-soft" : value >= 6 ? "text-info-soft" : value >= 4 ? "text-warning-soft" : "text-danger-soft";

  return (
    <div className={analysisPillClassName}>
      <div className="flex items-center justify-between gap-3">
        <span className={analysisPillAccentEyebrowClassName}>{label}</span>
        <span className={clsx("mono-face text-sm", tone)}>{value.toFixed(1)}</span>
      </div>
      <p className="mt-1 text-xs text-muted">{summary}</p>
    </div>
  );
}
