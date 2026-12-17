import { describe, expect, it } from "vitest";

import { buildSpriteUrls, formatName, normalizeName, toTitleCase } from "../../lib/domain/names";

describe("names utilities", () => {
  it("normalizes punctuation, spacing, and gender suffixes", () => {
    expect(normalizeName("  Farfetch’d  ")).toBe("farfetchd");
    expect(normalizeName("Nidoran♀")).toBe("nidoran-f");
    expect(normalizeName("Mr. Mime")).toBe("mr-mime");
  });

  it("formats dashed and spaced inputs into title case words", () => {
    expect(formatName("porygon-z")).toBe("Porygon Z");
    expect(formatName("  mime jr ")).toBe("Mime Jr");
    expect(toTitleCase("sERPERIOR")).toBe("Serperior");
  });
});

describe("buildSpriteUrls", () => {
  it("uses one local pixel sprite per name, for every generation and form", () => {
    expect(buildSpriteUrls("Serperior", 497)).toEqual({
      spriteUrl: "/sprites/pokemon/serperior.png",
      animatedSpriteUrl: undefined,
      fallbackSpriteUrl: "/sprites/pokemon/dex/497.png",
    });
    expect(buildSpriteUrls("Hatterene", 858).spriteUrl).toBe("/sprites/pokemon/hatterene.png");
    expect(buildSpriteUrls("Charizard-Mega-X", 6).spriteUrl).toBe("/sprites/pokemon/charizard-mega-x.png");
    expect(buildSpriteUrls("Darmanitan-Zen", 555).spriteUrl).toBe("/sprites/pokemon/darmanitan-zen.png");
  });

  it("puts shiny sprites in their own folder and encodes odd names", () => {
    expect(buildSpriteUrls("Pikachu-Cosplay", 25, { shiny: true }).spriteUrl).toBe("/sprites/pokemon/shiny/pikachu-cosplay.png");
    expect(buildSpriteUrls("Nidoran♀", 29).spriteUrl).toBe("/sprites/pokemon/nidoran-f.png");
    expect(buildSpriteUrls("Zygarde-50%", 718).spriteUrl).toBe("/sprites/pokemon/zygarde-50%25.png");
  });

  it("has no dex fallback without a dex number", () => {
    expect(buildSpriteUrls("MissingNo")).toEqual({
      spriteUrl: "/sprites/pokemon/missingno.png",
      animatedSpriteUrl: undefined,
      fallbackSpriteUrl: undefined,
    });
  });
});
