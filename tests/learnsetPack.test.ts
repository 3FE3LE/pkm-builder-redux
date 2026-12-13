import { describe, expect, it } from "vitest";

import { packPokemonIndex, unpackPokemonIndex } from "@/lib/learnsetPack";
import { getLocalPokemonIndex } from "@/lib/localDex";

describe("learnsetPack", () => {
  it("round-trips a small index, keeping extra learnset fields", () => {
    const index = {
      charizard: {
        name: "Charizard",
        learnsets: {
          levelUp: [{ level: 1, move: "Scratch" }, { level: 36, move: "Flamethrower" }],
          machines: [
            { source: "TM35", move: "Flamethrower", tab: "tm", machineNumber: 35 },
            { source: "Tutor (Driftveil)", move: "Heat Wave", tab: "tutor", machineNumber: null },
          ],
          eggMoves: ["Dragon Dance"],
        },
      },
      "charizard-gmax": {
        name: "Charizard-Gmax",
        learnsets: { levelUp: [], machines: [], inheritedFrom: "charizard", replaceMachines: true },
      },
      missingno: { name: "MissingNo" },
    };

    const { pokemonIndex, learnsetPack } = packPokemonIndex(index);

    expect(pokemonIndex.charizard).toEqual({ name: "Charizard" });
    expect(unpackPokemonIndex(pokemonIndex, learnsetPack)).toEqual(index);
    expect(unpackPokemonIndex(pokemonIndex, null)).toBe(pokemonIndex);
  });

  it.each(["redux", "bb2"] as const)("rebuilds the full %s index and shrinks the payload", (game) => {
    const index = getLocalPokemonIndex(game) as Record<string, { learnsets?: never }>;
    const packed = packPokemonIndex(index);

    expect(unpackPokemonIndex(packed.pokemonIndex, packed.learnsetPack)).toEqual(index);
    const before = JSON.stringify(index).length;
    const after = JSON.stringify(packed).length;
    expect(after / before).toBeLessThan(0.45);
  }, 60_000);
});
