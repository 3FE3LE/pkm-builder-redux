import { describe, expect, it } from "vitest";

import { getDexPokemonDetailPageData, getDexSpeciesRouteEntry } from "@/lib/dexDetailPageData";

// La primera llamada construye toda la dex de BB2; bajo la suite completa supera los 5 s.
describe("dex form detail pages", { timeout: 30_000 }, () => {
  it("opens a BB2 form with its own data and the base species context", () => {
    const detail = getDexPokemonDetailPageData("pikachu-cosplay", {}, "bb2");
    expect(detail?.pokemon.name).toBe("Pikachu-Cosplay");
    expect(detail?.pokemon.stats?.bst).toBe(430);
    expect(detail?.pokemon.abilities).toEqual(["Costar"]);
    expect(detail?.closeHref).toContain("#dex-entry-pikachu");
    expect(detail?.forms.find((form) => form.current)?.slug).toBe("pikachu-cosplay");
    expect(detail?.forms.some((form) => form.slug === "pikachu" && !form.current)).toBe(true);
  });

  it("marks the base species as current on its own page", () => {
    const detail = getDexPokemonDetailPageData("rotom", {}, "redux");
    expect(detail?.forms.find((form) => form.current)?.slug).toBe("rotom");
  });

  it("opens Redux synthetic forms and resolves route entries", () => {
    const detail = getDexPokemonDetailPageData("rotom-wash", {}, "redux");
    expect(detail?.pokemon.types).toEqual(["Electric", "Water"]);
    expect(getDexSpeciesRouteEntry("rotom-wash", "redux")?.name).toBe("Rotom-Wash");
    expect(getDexPokemonDetailPageData("not-a-pokemon", {}, "bb2")).toBeNull();
  });
});
