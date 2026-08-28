import { describe, expect, it } from "vitest";
import { deriveCharacterFeatures } from "./rules2014.js";

describe("portal character-choice catalog", () => {
  it("exposes race-linked subrace and class-linked subclass options", () => {
    const options = deriveCharacterFeatures({}).options;
    const dragonborn = options.races.find((option) => option.name === "Dragonborn");
    const ranger = options.classes.find((option) => option.name === "Ranger");

    expect(dragonborn).toBeTruthy();
    expect(ranger).toBeTruthy();
    expect(options.subraces.filter((option) => option.parent === dragonborn.key).map((option) => option.name))
      .toContain("Green Dragonborn (PHB)");
    expect(options.subclasses.filter((option) => option.parent === ranger.key).length).toBeGreaterThan(0);
  });

  it("resolves the PHB green Dragonborn ancestry details and scaling", () => {
    const result = deriveCharacterFeatures({ race: "Dragonborn", subrace: "Green Dragonborn (PHB)", level: 6 });
    const features = result.sections.flatMap((section) => section.items);
    const breath = features.find((feature) => feature.name === "Breath Weapon");
    const resistance = features.find((feature) => feature.name === "Damage Resistance");

    expect(result.resolved.subrace).toBe("Green Dragonborn (PHB)");
    expect(breath.summary).toContain("15-foot cone");
    expect(breath.summary).toContain("Constitution save");
    expect(breath.summary).toContain("3d6 poison");
    expect(resistance.summary).toContain("poison damage");
  });

  it("lists every PHB Dragonborn color as a Dragonborn subrace", () => {
    const options = deriveCharacterFeatures({}).options;
    const dragonbornKey = options.races.find((option) => option.name === "Dragonborn").key;
    const phbColors = options.subraces
      .filter((option) => option.parent === dragonbornKey && option.name.endsWith("Dragonborn (PHB)"))
      .map((option) => option.name);

    expect(phbColors).toEqual(expect.arrayContaining([
      "Black Dragonborn (PHB)", "Blue Dragonborn (PHB)", "Brass Dragonborn (PHB)",
      "Bronze Dragonborn (PHB)", "Copper Dragonborn (PHB)", "Gold Dragonborn (PHB)",
      "Green Dragonborn (PHB)", "Red Dragonborn (PHB)", "Silver Dragonborn (PHB)",
      "White Dragonborn (PHB)",
    ]));
    expect(phbColors).toHaveLength(10);
  });
});
