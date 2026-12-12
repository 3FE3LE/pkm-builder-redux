import { beforeEach, describe, expect, it, vi } from "vitest";

import { getWorldData } from "../lib/worldData";
import {
  findWorldArea,
  findWorldGifts,
  findWorldItems,
  findWorldTrades,
  normalizeWorldName,
} from "../lib/worldDataSchema";

describe("worldData", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("loads bundled world reference data", () => {
    const worldData = getWorldData();

    expect(worldData.gifts).toContainEqual(
      expect.objectContaining({
        name: "Snivy, Tepig or Oshawott",
        location: "Aspertia City, Lookout Spot.",
      }),
    );
    expect(worldData.trades).toContainEqual(
      expect.objectContaining({
        name: "Togepi Trade",
        requested: "a Meowth",
        received: "Togepi",
      }),
    );
    expect(worldData.items).toContainEqual(
      expect.objectContaining({
        area: "Route 19",
      }),
    );
    expect(worldData.wildAreas).toContainEqual(
      expect.objectContaining({
        area: "Aspertia City",
      }),
    );
  });

  it("normalizes and finds world entries by area or partial location", () => {
    const worldData = getWorldData();

    expect(normalizeWorldName("Aspertia City, Lookout Spot.")).toBe("aspertia city lookout spot");

    expect(findWorldArea(worldData.wildAreas, "aspertia-city")).toEqual(
      expect.objectContaining({
        area: "Aspertia City",
      }),
    );
    expect(findWorldGifts(worldData.gifts, "lookout spot")).toContainEqual(
      expect.objectContaining({
        name: "Snivy, Tepig or Oshawott",
      }),
    );
    expect(findWorldTrades(worldData.trades, "route-4")).toContainEqual(
      expect.objectContaining({
        name: "Togepi Trade",
      }),
    );
    expect(findWorldItems(worldData.items, "route 19")).toEqual(
      expect.objectContaining({
        area: "Route 19",
      }),
    );
  });

  it("returns empty results when no world entry matches", () => {
    const worldData = getWorldData();

    expect(findWorldArea(worldData.wildAreas, "missing area")).toBeUndefined();
    expect(findWorldGifts(worldData.gifts, "missing area")).toEqual([]);
    expect(findWorldTrades(worldData.trades, "missing area")).toEqual([]);
    expect(findWorldItems(worldData.items, "missing area")).toBeUndefined();
  });

  it("returns empty arrays when reference files are missing", async () => {
    const cwdSpy = vi.spyOn(process, "cwd").mockReturnValue("/tmp/pkm-builder-redux-missing-reference");

    try {
      const { getWorldData: getWorldDataWithMissingFiles } = await import("../lib/worldData");
      expect(getWorldDataWithMissingFiles()).toEqual({
        gifts: [],
        trades: [],
        items: [],
        wildAreas: [],
      });
    } finally {
      cwdSpy.mockRestore();
    }
  });
});

describe("worldData (Boundless Black 2)", () => {
  it("loads wild areas, gifts and item locations extracted from the BB2 docs", () => {
    const world = getWorldData("bb2");

    const aspertia = world.wildAreas.find((area) => area.area === "Aspertia City");
    expect(aspertia?.methods[0]?.encounters[0]).toMatchObject({ species: "Basculin", rate: "60%" });
    expect(world.gifts.some((gift) => gift.name === "Pikachu-Cosplay")).toBe(true);
    expect(world.items.some((entry) => entry.items.some((item) => item.startsWith("TM109")))).toBe(true);
    expect(world.trades).toEqual([]);
  });

  it("keeps Redux world data separate", () => {
    expect(getWorldData("redux").wildAreas.length).not.toBe(getWorldData("bb2").wildAreas.length);
  });
});

describe("game extras (Boundless Black 2)", () => {
  it("exposes level caps, trainers and machines", async () => {
    const { getLevelCaps, getMachines, getTrainers } = await import("../lib/worldData");

    expect(getLevelCaps("bb2")[0]).toMatchObject({ badges: 0, levelCap: 15, nextBoss: "Cheren" });
    const cheren = getTrainers("bb2").find((trainer) => trainer.name === "Cheren");
    expect(cheren?.teams.map((team) => team.mode)).toEqual(["normal", "challenge"]);
    expect(getMachines("bb2").some((machine) => machine.machine === "TM109" && machine.move === "Endure")).toBe(true);
    expect(getLevelCaps("redux")).toEqual([]);
  });
});
