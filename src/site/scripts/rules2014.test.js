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

  it("derives level-scaled class resources for sorcerers and monks", () => {
    const sorcerer = deriveCharacterFeatures({ class: "Sorcerer", subclass: "Draconic Bloodline", level: 7 });
    const monk = deriveCharacterFeatures({ class: "Monk", subclass: "Way of the Open Hand", level: 5 });

    expect(sorcerer.resources.find((resource) => resource.id === "sorcerer.sorcery-points")).toMatchObject({
      max: 7,
      unit: "points",
      recharge: "long",
    });
    expect(monk.resources.find((resource) => resource.id === "monk.ki")).toMatchObject({
      max: 5,
      recharge: "short",
    });
  });

  it("adds subclass-specific pools only for the selected subclass", () => {
    const battleMaster = deriveCharacterFeatures({ class: "Fighter", subclass: "Battle Master", level: 10 });
    const champion = deriveCharacterFeatures({ class: "Fighter", subclass: "Champion", level: 10 });
    const superiority = battleMaster.resources.find((resource) => resource.id === "fighter.battle-master.superiority-dice");

    expect(superiority).toMatchObject({ max: 5, die: 10, recharge: "short" });
    expect(champion.resources.some((resource) => resource.id === "fighter.battle-master.superiority-dice")).toBe(false);
  });

  it("uses the character's ability modifier for ability-based pools", () => {
    const bard = deriveCharacterFeatures({
      class: "Bard",
      level: 5,
      abilities: { charisma: 18 },
    });

    expect(bard.resources.find((resource) => resource.id === "bard.bardic-inspiration")).toMatchObject({
      max: 4,
      die: 8,
      recharge: "short",
    });
  });

  it("lists and unlocks the selected Cleric domain spells", () => {
    const cleric = deriveCharacterFeatures({ class: "Cleric", subclass: "Life Domain", level: 5 });
    const domainFeature = cleric.sections
      .flatMap((section) => section.items)
      .find((feature) => feature.name === "Domain Spells");

    expect(domainFeature.summary).toContain("Cleric 1: Bless, Cure Wounds");
    expect(domainFeature.summary).toContain("Cleric 9: Mass Cure Wounds, Raise Dead");
    expect(cleric.alwaysPreparedSpells.map((spell) => spell.name)).toEqual([
      "Bless", "Cure Wounds", "Lesser Restoration", "Spiritual Weapon", "Beacon of Hope", "Revivify",
    ]);
  });
});
