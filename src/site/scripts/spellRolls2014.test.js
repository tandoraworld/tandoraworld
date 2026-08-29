import { describe, expect, it } from "vitest";
import { extractSpellRolls2014 } from "./spellRolls2014.js";

describe("2014 spell roll extraction", () => {
  it("keeps multiple damage components separate", () => {
    const rolls = extractSpellRolls2014({ description: "The target takes 1d10 piercing damage. Each creature then takes 2d6 cold damage." });
    expect(rolls.map((roll) => [roll.formula, roll.damageType])).toEqual([["1d10", "Piercing"], ["2d6", "Cold"]]);
  });

  it("separates healing and temporary hit points", () => {
    const rolls = extractSpellRolls2014({ description: "A creature regains 1d8 + your spellcasting ability modifier hit points and gains 1d6 temporary hit points." });
    expect(rolls.map((roll) => roll.kind)).toEqual(["healing", "temporary hit points"]);
  });

  it("does not create extra buttons from cantrip scaling totals", () => {
    const rolls = extractSpellRolls2014({ description: "The target takes 1d6 fire damage. The damage increases by 1d6 at 5th level (2d6), 11th level (3d6), and 17th level (4d6)." });
    expect(rolls).toHaveLength(1);
    expect(rolls[0].formula).toBe("1d6");
  });

  it("treats a d100 outcome table as an effect rather than damage", () => {
    const rolls = extractSpellRolls2014({ description: "The DM rolls a d100 and consults the table to determine what form the creature takes." });
    expect(rolls).toEqual(expect.arrayContaining([
      expect.objectContaining({ formula: "1d100", kind: "effect" }),
    ]));
  });
});
