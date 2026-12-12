import { beforeEach, describe, expect, it } from "vitest";

import { useBuilderStore } from "@/lib/builderStore";
import { getActiveLevelCap, getGameLevelCaps } from "@/lib/levelCaps";
import { createEmptyRunState } from "@/lib/runState";

describe("level caps", () => {
  beforeEach(() => {
    useBuilderStore.setState({ run: createEmptyRunState("bb2") });
  });

  it("lists only the caps the game documents", () => {
    expect(getGameLevelCaps("redux")).toEqual([]);
    const bb2 = getGameLevelCaps("bb2");
    expect(bb2[0]).toMatchObject({ badges: 0, levelCap: 15, nextBoss: "Cheren" });
    expect(bb2.every((stage) => stage.levelCap > 0)).toBe(true);
  });

  it("is off until enabled in settings, then follows the chosen badges", () => {
    expect(getActiveLevelCap("bb2", useBuilderStore.getState().run.preferences.levelCap)).toBeNull();

    useBuilderStore.getState().setLevelCapPreference({ enabled: true });
    expect(getActiveLevelCap("bb2", useBuilderStore.getState().run.preferences.levelCap)?.levelCap).toBe(15);

    useBuilderStore.getState().setLevelCapPreference({ badges: 3 });
    expect(useBuilderStore.getState().run.preferences.levelCap).toEqual({ enabled: true, badges: 3 });
    expect(getActiveLevelCap("bb2", useBuilderStore.getState().run.preferences.levelCap)?.levelCap).toBe(34);
    expect(getActiveLevelCap("redux", { enabled: true, badges: 3 })).toBeNull();
  });
});
