import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/team/shared/StatRadar", () => ({
  EffectiveStatsRadar: ({ level, nature }: { level: number; nature: string }) => (
    <div>{`radar-${level}-${nature}`}</div>
  ),
}));

vi.mock("@/components/team/shared/RoleAxes", () => ({
  RoleAxesCard: ({ role }: { role: { roleLabel?: string } }) => (
    <div>{role.roleLabel ?? "role-card"}</div>
  ),
}));

vi.mock("@/components/team/UI", () => ({
  MetaBadge: ({ label }: { label: string }) => <div>{label}</div>,
  MiniPill: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { StatsSection } from "@/components/team/editor/StatsSection";

function createMember(overrides: Record<string, unknown> = {}) {
  return {
    id: "1",
    species: "Riolu",
    nickname: "Rio",
    locked: false,
    shiny: false,
    level: 20,
    gender: "unknown",
    nature: "Serious",
    ability: "",
    item: "",
    moves: [],
    ivs: { hp: 12, atk: 14, def: 16, spa: 18, spd: 20, spe: 22 },
    evs: { hp: 40, atk: 50, def: 60, spa: 70, spd: 80, spe: 90 },
    ...overrides,
  };
}

describe("EditorStatsSection", () => {
  it("shows the empty fallback when there is no resolved species data", () => {

    render(
      <StatsSection
        member={createMember() as never}
        currentLevel={20}
        currentNature="Serious"
        currentAbility=""
        currentItem=""
        weather="clear"
        abilityCatalog={[]}
        itemCatalog={[]}
        hasEvolution={false}
        getIssue={() => undefined}
        updateEditorMember={vi.fn()}
      />,
    );

    expect(screen.getByText(/completa una especie válida/i)).toBeTruthy();
    expect(screen.queryByText(/bst/i)).toBeNull();
    expect(screen.getByText("390")).toBeTruthy();
    expect(screen.getByText(/quedan 120/)).toBeTruthy();
  });

  it("renders radar, role axes, modifiers, issues and clamps iv/ev edits", async () => {
    const user = userEvent.setup();
    const updateEditorMember = vi.fn();
    const lastUpdate = () => updateEditorMember.mock.calls.at(-1)?.[0](createMember());

    render(
      <StatsSection
        member={createMember() as never}
        resolved={
          {
            resolvedStats: {
              hp: 70,
              atk: 80,
              def: 65,
              spa: 75,
              spd: 60,
              spe: 90,
              bst: 440,
            },
            resolvedTypes: ["Fighting"],
            statModifiers: [
              { source: "Ability", stat: "atk", label: "Huge Power" },
            ],
            abilityDetails: { name: "Huge Power", effect: "Doubles Attack." },
            itemDetails: { name: "Choice Scarf", effect: "Boosts Speed." },
          } as never
        }
        roleRecommendation={{ roleLabel: "speed control" } as never}
        currentLevel={35}
        currentNature="Jolly"
        currentAbility="Huge Power"
        currentItem="Choice Scarf"
        weather="sun"
        abilityCatalog={[]}
        itemCatalog={[]}
        hasEvolution
        getIssue={(field) =>
          field === "evs"
            ? "Too many EVs"
            : field === "ivs.hp"
              ? "HP IV issue"
              : field === "evs.hp"
                ? "HP EV issue"
                : undefined
        }
        updateEditorMember={updateEditorMember}
      />,
    );

    expect(screen.getByText("BST 440")).toBeTruthy();
    expect(screen.getByText("radar-35-Jolly")).toBeTruthy();
    expect(screen.getByText("speed control")).toBeTruthy();
    expect(screen.getByText("Ability: Huge Power")).toBeTruthy();
    expect(screen.getByText("Too many EVs")).toBeTruthy();
    expect(screen.getByText("HP IV issue · HP EV issue")).toBeTruthy();
    // Jolly: sube Spe, baja SpA.
    expect(screen.getByText("Spe ↑")).toBeTruthy();
    expect(screen.getByText("SpA ↓")).toBeTruthy();

    // IV: se puede vaciar y reescribir; se confirma con Enter y se limita a 31.
    const hpIv = screen.getByRole("textbox", { name: "IV de HP" });
    await user.clear(hpIv);
    await user.type(hpIv, "45{Enter}");
    expect(lastUpdate()).toMatchObject({ ivs: expect.objectContaining({ hp: 31 }) });

    // Flechas: suben de 1 en 1.
    await user.click(screen.getByRole("textbox", { name: "IV de Atk" }));
    await user.keyboard("{ArrowUp}");
    expect(lastUpdate()).toMatchObject({ ivs: expect.objectContaining({ atk: 15 }) });

    // EV exacto: se limita a 252 y a lo que queda de 510 (los demás suman 340).
    const atkEv = screen.getByRole("textbox", { name: "EV exacto de Atk" });
    await user.clear(atkEv);
    await user.type(atkEv, "252{Enter}");
    expect(lastUpdate()).toMatchObject({ evs: expect.objectContaining({ atk: 170 }) });

    // Atajos.
    await user.click(screen.getByRole("button", { name: "IV 31" }));
    expect(lastUpdate()).toMatchObject({ ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 } });
    await user.click(screen.getByRole("button", { name: "Limpiar EV" }));
    expect(lastUpdate()).toMatchObject({ evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } });
  });
});
