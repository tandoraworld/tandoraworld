import { describe, expect, it } from "vitest";
import {
  calculatedDerivedVitals,
  effectiveWeaponDamageFormula,
  proficiencyBonusForLevel,
} from "./characterCalculations2014.js";

describe("2014 character calculations", () => {
  it("calculates proficiency across all four tiers", () => {
    expect([1, 5, 9, 13, 17, 20].map(proficiencyBonusForLevel)).toEqual([2, 3, 4, 5, 6, 6]);
  });

  it("calculates initiative, passive Perception, and class speed", () => {
    const sheet = {
      identity: { race: "Wood Elf", className: "Monk", level: 6 },
      abilities: { dexterity: 16, wisdom: 14 },
      skills: { perception: { proficiency: 1 } },
      training: { feats: [] },
    };
    expect(calculatedDerivedVitals(sheet)).toEqual({ speed: 50, initiative: 3, passivePerception: 15, proficiencyBonus: 3 });
  });

  it("adds the relevant ability modifier and optional DM bonus to weapon damage", () => {
    const abilities = { strength: 16, dexterity: 12 };
    expect(effectiveWeaponDamageFormula({ damage: "1d6", attackMode: "melee", damageAbilityMode: "auto", damageExtraBonus: 0 }, abilities)).toBe("1d6 + 3");
    expect(effectiveWeaponDamageFormula({ damage: "1d8", attackMode: "ranged", damageAbilityMode: "auto", damageExtraBonus: 2 }, abilities)).toBe("1d8 + 3");
    expect(effectiveWeaponDamageFormula({ damage: "1d4 + 1", attackMode: "finesse", damageAbilityMode: "none", damageExtraBonus: 0 }, abilities)).toBe("1d4 + 1");
  });
});
