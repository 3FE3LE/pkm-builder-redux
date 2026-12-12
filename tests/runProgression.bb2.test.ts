import { describe, expect, it } from "vitest";

import { getAvailableFormsForSpecies, getBaseSpeciesName } from "@/lib/forms";
import { getLocalPokemonIndex } from "@/lib/localDex";
import {
  getContextualSourceAreasForMilestone,
  getEncounterMilestoneId,
  getFurthestMilestoneIdIn,
  getMilestoneProjectedLevel,
  getRunEncounterCatalog,
  REDUX_PROGRESSION,
} from "@/lib/runEncounters";
import { createEmptyRunState } from "@/lib/runState";
import { getRunProgression } from "@/lib/worldData";

describe("BB2 run progression", () => {
  const progression = getRunProgression("bb2");

  it("loads only for BB2", () => {
    expect(getRunProgression("redux")).toBeNull();
    expect(progression?.game).toBe("bb2");
    expect(progression?.milestoneOrder[0]).toBe("bb2-0");
  });

  it("uses the BB2 encounter catalog and milestones", () => {
    const challenge = getRunEncounterCatalog("challenge", progression);
    expect(challenge.length).toBeGreaterThan(20);
    expect(challenge.some((encounter) => /Cheren/.test(encounter.label))).toBe(true);
    const first = challenge[0];
    expect(getEncounterMilestoneId(first, progression)).toBe("bb2-0");
    expect(getFurthestMilestoneIdIn(progression, "bb2-0", "bb2-3")).toBe("bb2-3");
    expect(getMilestoneProjectedLevel("bb2-1", progression)).toBe(21);
  });

  it("maps BB2 checkpoints to their story areas", () => {
    expect(getContextualSourceAreasForMilestone("bb2-1", progression)).toContain("Virbank City");
  });

  it("keeps Redux progression unchanged by default", () => {
    expect(getRunEncounterCatalog("challenge")).toEqual(getRunEncounterCatalog("challenge", null));
    expect(REDUX_PROGRESSION.defaultMilestoneId).toBe("floccesy");
  });

  it("starts each game on its own first checkpoint", () => {
    expect(createEmptyRunState("redux").progress.milestoneId).toBe("floccesy");
    expect(createEmptyRunState("bb2").progress.milestoneId).toBe("bb2-0");
  });
});

describe("data-driven forms", () => {
  it("groups modern forms from the BB2 index", () => {
    const index = getLocalPokemonIndex("bb2");
    const charizard = getAvailableFormsForSpecies("Charizard", index);
    expect(charizard[0]).toBe("Charizard");
    expect(charizard).toEqual(expect.arrayContaining(["Charizard-Mega-X", "Charizard-Mega-Y"]));
    expect(getBaseSpeciesName("Pikachu-Cosplay", index)).toBe("Pikachu");
    expect(getAvailableFormsForSpecies("Pikachu-Cosplay", index)).toContain("Pikachu");
  });

  it("falls back to the Redux form table without a modern index", () => {
    expect(getAvailableFormsForSpecies("Rotom-Wash")).toContain("Rotom-Heat");
    expect(getBaseSpeciesName("Rotom-Wash")).toBe("Rotom");
  });
});
