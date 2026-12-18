import { describe, expect, it } from "vitest";

import {
  getCanonicalPokemonIndex,
  getLocalAbilityIndex,
  getLocalDexList,
  getLocalItemIndex,
  getLocalMoveIndex,
  getLocalPokemonIndex,
  getLocalSpeciesList,
} from "../lib/localDex";

describe("localDex (Boundless Black 2)", () => {
  it("loads the modern national dex with all 1025 species", () => {
    const species = getLocalSpeciesList("bb2");
    expect(species).toHaveLength(1025);
    expect(species[0]).toMatchObject({ name: "Bulbasaur", dex: 1 });
    expect(species.at(-1)?.dex).toBe(1025);
  });

  it("keeps forms, megas and cosplay pikachu in the pokemon index with learnsets", () => {
    const index = getLocalPokemonIndex("bb2") as Record<string, any>;

    expect(index["pikachu-cosplay"].types).toEqual(["Electric"]);
    expect(index["charizard-mega-x"].types).toEqual(["Fire", "Dragon"]);
    expect(index["charizard-mega-x"].learnsets.levelUp.length).toBeGreaterThan(0);
    expect(index.clefairy.types).toEqual(["Fairy"]);
    expect(index["rotom-wash"]).toBeTruthy();
    expect(index["deoxys-attack"]).toBeTruthy();
  });

  it("does not mix data with the Redux dex", () => {
    const redux = getLocalPokemonIndex("redux") as Record<string, any>;
    const bb2 = getCanonicalPokemonIndex("bb2") as Record<string, any>;

    expect(redux["charizard-mega-x"]).toBeUndefined();
    expect(bb2["charizard-mega-x"]).toBeTruthy();
    expect(getLocalSpeciesList("redux")).toHaveLength(649);
  });

  it("exposes modern moves, abilities and items", () => {
    expect((getLocalMoveIndex("bb2") as Record<string, any>)["moonblast"]).toMatchObject({
      type: "Fairy",
      damageClass: "special",
      power: 95,
    });
    expect((getLocalAbilityIndex("bb2") as Record<string, any>)["pixilate"]).toBeTruthy();
    expect((getLocalItemIndex("bb2") as Record<string, any>)["charizardite-x"]).toMatchObject({
      category: "Mega Stones",
    });
  });

  it("builds a dex list that flags ROM changes against the modern base", () => {
    const list = getLocalDexList("bb2");
    expect(list).toHaveLength(1025);
    expect(list.find((entry) => entry.slug === "bulbasaur")?.hasStatChanges).toBe(false);
    expect(list.some((entry) => entry.hasStatChanges)).toBe(true);
  });

  it("applies ROM data: Cosplay Pikachu stats, Gigantamax-as-Mega forms and ROM TMs", () => {
    const index = getLocalPokemonIndex("bb2") as Record<string, any>;

    expect(index["pikachu-cosplay"].stats).toMatchObject({ hp: 45, atk: 80, spe: 120, bst: 430 });
    expect(index["pikachu-cosplay"].abilities).toEqual(["Costar"]);
    expect(index["charizard-gmax"]).toMatchObject({ tag: "Mega", abilities: ["Sheer Force"] });
    expect(index["charizard-gmax"].learnsets.levelUp.length).toBeGreaterThan(0);
    expect(index.bulbasaur.learnsets.machines.every((entry: any) => /^(TM|HM)\d+$|^Tutor/.test(entry.source))).toBe(true);
    expect(index.eevee.nextEvolutions).toEqual(expect.arrayContaining(["Sylveon", "Vaporeon"]));
    expect(index.eevee.nextEvolutions).not.toContain("Eevee-Gmax");
  });

  it("uses ROM move numbers with modern names", () => {
    const moves = getLocalMoveIndex("bb2") as Record<string, any>;
    expect(moves["ancient-power"]).toMatchObject({ name: "Ancient Power", type: "Rock" });
    expect(moves["electric-terrain"]?.description).toBeTruthy();
  });

  it("keeps egg moves on every evolution stage, not only the first one", () => {
    const index = getLocalPokemonIndex("bb2") as Record<string, any>;
    for (const species of ["hatenna", "hattrem", "hatterene"]) {
      expect(index[species]?.learnsets?.eggMoves).toContain("Quash");
    }
  });

  it("adds Gen 5 egg moves to Redux and inherits them too", () => {
    const index = getLocalPokemonIndex("redux") as Record<string, any>;
    expect(index.riolu?.learnsets?.eggMoves).toContain("Bullet Punch");
    expect(index.lucario?.learnsets?.eggMoves).toContain("Bullet Punch");
    expect(index.dragonite?.learnsets?.eggMoves).toContain("Extreme Speed");
  });
});
