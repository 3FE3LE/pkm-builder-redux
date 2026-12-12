import { describe, expect, it } from "vitest";

import { getFormRequiredItem, reconcileHeldItemForm } from "@/lib/forms";

const index = {
  charizard: { name: "Charizard", baseSpecies: "Charizard" },
  "charizard-mega-x": { name: "Charizard-Mega-X", baseSpecies: "Charizard", requiredItem: "Charizardite X" },
  "charizard-gmax": { name: "Charizard-Gmax", baseSpecies: "Charizard", requiredItem: "Charizardite G" },
  pikachu: { name: "Pikachu", baseSpecies: "Pikachu" },
  "pikachu-cosplay": { name: "Pikachu-Cosplay", baseSpecies: "Pikachu" },
};

const member = (species: string, item = "") => ({ species, item });

describe("reconcileHeldItemForm", () => {
  it("equips the stone when a mega or gigantamax form is picked", () => {
    expect(reconcileHeldItemForm(member("Charizard", "Leftovers"), member("Charizard-Gmax", "Leftovers"), index)).toEqual(
      member("Charizard-Gmax", "Charizardite G"),
    );
    expect(getFormRequiredItem("Charizard-Mega-X", index)).toBe("Charizardite X");
  });

  it("switches to the form whose stone gets equipped", () => {
    expect(reconcileHeldItemForm(member("Charizard"), member("Charizard", "Charizardite X"), index)).toEqual(
      member("Charizard-Mega-X", "Charizardite X"),
    );
    expect(
      reconcileHeldItemForm(member("Charizard-Mega-X", "Charizardite X"), member("Charizard-Mega-X", "Charizardite G"), index),
    ).toEqual(member("Charizard-Gmax", "Charizardite G"));
  });

  it("reverts to the base form when the stone is removed", () => {
    expect(reconcileHeldItemForm(member("Charizard-Gmax", "Charizardite G"), member("Charizard-Gmax", "Life Orb"), index)).toEqual(
      member("Charizard", "Life Orb"),
    );
  });

  it("drops the stone when going back to a form that needs no item", () => {
    expect(reconcileHeldItemForm(member("Charizard-Mega-X", "Charizardite X"), member("Charizard", "Charizardite X"), index)).toEqual(
      member("Charizard", ""),
    );
  });

  it("leaves species without item forms alone", () => {
    const next = member("Pikachu-Cosplay", "Light Ball");
    expect(reconcileHeldItemForm(member("Pikachu", "Light Ball"), next, index)).toBe(next);
    expect(reconcileHeldItemForm(member("Charizard"), member("Charizard", "Leftovers"), null)).toEqual(member("Charizard", "Leftovers"));
  });
});
