"use client";

import { TypeBadge } from "@/components/BuilderShared";
import { CoverageBadge } from "@/components/team/UI";
import clsx from "clsx";

const analysisPanelShellClassName = "rounded-2xl p-3 sm:p-4";
const analysisPanelTitleClassName = "display-face text-sm text-accent";
const analysisPanelDescriptionClassName = "mt-1 text-sm text-muted";
const analysisPillClassName = "rounded-xl border border-line bg-surface-2 px-3 py-2";
const analysisPillAccentEyebrowClassName = "display-face micro-label text-accent";

type CoverageEntry = {
  defenseType: string;
  bucket: "x0" | "x0.25" | "x0.5" | "x1" | "x2" | "x4";
};

type DefensiveSections = ReturnType<typeof import("@/lib/teamAnalysis").buildDefensiveSections>;
type CheckpointRisk = ReturnType<typeof import("@/lib/domain/checkpointScoring").buildCheckpointRiskSnapshot>;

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
        {coveredCoverage.length
          ? `Golpeas súper efectivo a ${coveredCoverage.length} de 18 tipos.`
          : "Agrega movimientos para calcular la cobertura."}
      </p>
      <div className="mt-3 space-y-3">
        <CompactBadgeRow
          title="Sin súper efectivo"
          emptyLabel={
            coveredCoverage.length
              ? "Ninguno: tu moveset golpea bien a todos los tipos."
              : "—"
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
        Resistencias menos debilidades por tipo de ataque; los tipos compensados no aparecen.
      </p>
      <div className="mt-3 space-y-3">
        <CompactBadgeRow
          title="Débil"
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

/** Por debajo de este puntaje (0-100) un área se muestra como punto a vigilar. */
const READING_WEAK_THRESHOLD = 70;

export function TeamRosterReadingPanel({
  checkpointRisk,
}: {
  checkpointRisk: CheckpointRisk;
}) {
  const riskState =
    checkpointRisk.totalRisk >= 7
      ? { label: "Fricción alta", tone: "text-danger-soft" }
      : checkpointRisk.totalRisk >= 4.5
        ? { label: "Fricción media", tone: "text-warning-soft" }
        : { label: "Fricción baja", tone: "text-accent-soft" };
  const areas = [
    { label: "Ataque", ...checkpointRisk.offense },
    { label: "Aguante", ...checkpointRisk.defense },
    { label: "Velocidad", ...checkpointRisk.speed },
    { label: "Roles", ...checkpointRisk.roles },
    { label: "Consistencia", ...checkpointRisk.consistency },
  ];
  // Lo accionable son las áreas flojas: se listan de peor a mejor; las sólidas quedan en una línea.
  const weakAreas = areas
    .filter((area) => area.score < READING_WEAK_THRESHOLD)
    .sort((left, right) => left.score - right.score);
  const solidAreas = areas.filter((area) => area.score >= READING_WEAK_THRESHOLD);

  return (
    <div className={analysisPanelShellClassName}>
      <div className="flex items-baseline justify-between gap-3">
        <p className={analysisPanelTitleClassName}>Puntos a vigilar</p>
        <p className={clsx("display-face micro-label-wide", riskState.tone)}>{riskState.label}</p>
      </div>
      {weakAreas.length ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {weakAreas.map((area) => (
            <ReadingPill key={area.label} label={area.label} value={area.score} summary={area.summary} />
          ))}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">Sin áreas flojas: el equipo está equilibrado.</p>
      )}
      {solidAreas.length && weakAreas.length ? (
        <p className="mt-2 text-xs text-muted">
          Bien cubierto: {solidAreas.map((area) => area.label.toLowerCase()).join(", ")}.
        </p>
      ) : null}
      {checkpointRisk.notes.length ? (
        <ul className="mt-3 space-y-1.5">
          {checkpointRisk.notes.slice(0, 3).map((note) => (
            <li key={note} className="text-sm text-muted">
              {note}
            </li>
          ))}
        </ul>
      ) : null}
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
  // Puntaje de 0 a 100.
  const tone = value >= 50 ? "text-warning-soft" : "text-danger-soft";

  return (
    <div className={analysisPillClassName}>
      <div className="flex items-center justify-between gap-3">
        <span className={analysisPillAccentEyebrowClassName}>{label}</span>
        <span className={clsx("mono-face text-sm tabular-nums", tone)}>{Math.round(value)}</span>
      </div>
      <p className="mt-1 text-xs text-muted">{summary}</p>
    </div>
  );
}
