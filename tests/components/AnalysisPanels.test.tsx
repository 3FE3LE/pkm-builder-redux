import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/BuilderShared", () => ({
  TypeBadge: ({
    type,
    trailing,
    emphasis,
  }: {
    type: string;
    trailing?: number;
    emphasis?: string;
  }) => <span>{`${type}${trailing ? `-${trailing}` : ""}${emphasis ? `-${emphasis}` : ""}`}</span>,
}));

vi.mock("@/components/team/UI", () => ({
  CoverageBadge: ({
    type,
    bucket,
  }: {
    type: string;
    bucket: string;
  }) => <span>{`${type}-${bucket}`}</span>,
  StatScaleLegend: () => null,
  StatBar: ({
    label,
    value,
  }: {
    label: string;
    value: number;
  }) => <div>{`${label}:${value}`}</div>,
}));

import {
  CoveragePanel,
  DefensiveThreatsPanel,
  TeamRosterReadingPanel,
} from "@/components/team/workspace/AnalysisPanels";

describe("AnalysisPanels", () => {
  it("renders coverage rows and their empty states", () => {
    const { rerender } = render(
      <CoveragePanel
        coveredCoverage={[
          { defenseType: "Water", bucket: "x2" },
          { defenseType: "Flying", bucket: "x4" },
        ]}
        uncoveredCoverage={[{ defenseType: "Steel", bucket: "x1" }]}
      />,
    );

    // Solo se listan los huecos; los tipos cubiertos se resumen en un conteo.
    expect(screen.getByText("Golpeas súper efectivo a 2 de 18 tipos.")).toBeTruthy();
    expect(screen.queryByText("Water-x2")).toBeNull();
    expect(screen.getByText("Steel-x1")).toBeTruthy();

    rerender(<CoveragePanel coveredCoverage={[]} uncoveredCoverage={[]} />);
    expect(screen.getByText("Agrega movimientos para calcular la cobertura.")).toBeTruthy();
  });

  it("renders defensive threats and empty defensive sections", () => {
    const { rerender } = render(
      <DefensiveThreatsPanel
        defensiveSections={{
          netWeak: [
            { attackType: "Ice", count: 2, severe: true },
            { attackType: "Rock", count: 1, severe: false },
          ],
          netResist: [{ attackType: "Water", count: 3 }],
          netImmune: [{ attackType: "Ground", count: 1 }],
        } as never}
      />,
    );

    expect(screen.getByText("Ice-2-danger")).toBeTruthy();
    expect(screen.getByText("Rock-1-normal")).toBeTruthy();
    expect(screen.getByText("Water-3-positive")).toBeTruthy();
    expect(screen.getByText("Ground-1-positive")).toBeTruthy();

    rerender(
      <DefensiveThreatsPanel
        defensiveSections={{ netWeak: [], netResist: [], netImmune: [] } as never}
      />,
    );

    expect(screen.getByText("No aparece una amenaza defensiva clara por tipos en el equipo actual.")).toBeTruthy();
    expect(screen.getByText("Todavía no aparece una defensa tipada clara.")).toBeTruthy();
    expect(screen.getByText("Todavía no aparece una inmunidad tipada clara.")).toBeTruthy();
  });

  it("lists only weak areas, worst first, plus notes and risk band", () => {
    const { rerender } = render(
      <TeamRosterReadingPanel
        checkpointRisk={{
          totalRisk: 7.4,
          offense: { score: 82, summary: "Buen daño inmediato." },
          defense: { score: 63, summary: "Bulk aceptable." },
          speed: { score: 44, summary: "Velocidad ajustada." },
          roles: { score: 38, summary: "Faltan roles." },
          consistency: { score: 75, summary: "Consistente." },
          notes: ["Falta resistir hielo.", "Buen pivot.", "Necesita speed control.", "Extra note"],
        } as never}
      />,
    );

    expect(screen.getByText("Fricción alta")).toBeTruthy();
    expect(screen.queryByText("Buen daño inmediato.")).toBeNull();
    const summaries = screen.getAllByText(/^(Faltan roles|Velocidad ajustada|Bulk aceptable)\.$/).map((node) => node.textContent);
    expect(summaries).toEqual(["Faltan roles.", "Velocidad ajustada.", "Bulk aceptable."]);
    expect(screen.getByText("38")).toBeTruthy();
    expect(screen.getByText("Bien cubierto: ataque, consistencia.")).toBeTruthy();
    expect(screen.getByText("Falta resistir hielo.")).toBeTruthy();
    expect(screen.queryByText("Extra note")).toBeNull();

    rerender(
      <TeamRosterReadingPanel
        checkpointRisk={{
          totalRisk: 5.2,
          offense: { score: 60, summary: "Ok." },
          defense: { score: 80, summary: "Ok." },
          speed: { score: 80, summary: "Ok." },
          roles: { score: 80, summary: "Ok." },
          consistency: { score: 80, summary: "Ok." },
          notes: [],
        } as never}
      />,
    );
    expect(screen.getByText("Fricción media")).toBeTruthy();

    rerender(
      <TeamRosterReadingPanel
        checkpointRisk={{
          totalRisk: 3.4,
          offense: { score: 85, summary: "Ok." },
          defense: { score: 85, summary: "Ok." },
          speed: { score: 85, summary: "Ok." },
          roles: { score: 85, summary: "Ok." },
          consistency: { score: 85, summary: "Ok." },
          notes: [],
        } as never}
      />,
    );
    expect(screen.getByText("Fricción baja")).toBeTruthy();
    expect(screen.getByText("Sin áreas flojas: el equipo está equilibrado.")).toBeTruthy();
  });
});
