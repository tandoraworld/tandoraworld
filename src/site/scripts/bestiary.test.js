import { describe, expect, it } from "vitest";
import { BESTIARY_TESTING } from "./bestiary.js";

const {
  normalizeCreature, blankCreature, parseDiceExpression, parseBonusEntries, savingThrowBonus, crNumber,
  creatureHasSpell, appendCreatureSpell, filteredSpellCatalog, normalizeFeature, inferFeatureRolls,
} = BESTIARY_TESTING;

describe("DM bestiary data", () => {
  it("creates a customizable quick NPC with table-ready basics", () => {
    const npc = blankCreature("npc", "quick");
    expect(npc.kind).toBe("npc");
    expect(npc.mode).toBe("quick");
    expect(npc.actions).toHaveLength(1);
    expect(npc.abilities.strength).toBe(10);
  });

  it("keeps live HP within the editable maximum", () => {
    const creature = normalizeCreature({ maximumHp: 12, currentHp: 30, temporaryHp: -4 }, "monster", "full");
    expect(creature.currentHp).toBe(12);
    expect(creature.temporaryHp).toBe(0);
  });

  it("preserves imported full stat-block groups", () => {
    const creature = normalizeCreature({
      name: "Example",
      traits: [{ name: "Keen Senses", description: "A complete trait." }],
      actions: [{ name: "Claw", attackBonus: 6, damage: "2d6+3+1d6" }],
      legendaryActions: [{ name: "Move", description: "Moves without provoking." }],
    }, "monster", "full");
    expect(creature.traits[0].name).toBe("Keen Senses");
    expect(creature.actions[0].damage).toBe("2d6 + 3 + 1d6");
    expect(creature.legendaryActions).toHaveLength(1);
  });

  it("parses mixed damage dice from imported attacks", () => {
    const terms = parseDiceExpression("2d10 + 7 + 1d8");
    expect(terms).toMatchObject([
      { type: "dice", count: 2, sides: 10 },
      { type: "number", value: 7 },
      { type: "dice", count: 1, sides: 8 },
    ]);
  });

  it("reads imported saving throw and skill bonuses for roll buttons", () => {
    expect(parseBonusEntries("Perception +5, Stealth +2")).toEqual([
      { name: "Perception", bonus: 5 },
      { name: "Stealth", bonus: 2 },
    ]);
    expect(parseBonusEntries("+6 Athletics; −1 Arcana")).toEqual([
      { name: "Athletics", bonus: 6 },
      { name: "Arcana", bonus: -1 },
    ]);
  });

  it("uses an explicit creature save bonus and falls back to the ability modifier", () => {
    const creature = normalizeCreature({ abilities: { strength: 18, dexterity: 12 }, saves: "Str +7" }, "monster", "full");
    expect(savingThrowBonus(creature, "strength", "STR")).toBe(7);
    expect(savingThrowBonus(creature, "dexterity", "DEX")).toBe(1);
  });

  it("sorts fractional challenge ratings numerically", () => {
    expect(crNumber("1/4")).toBe(0.25);
    expect(crNumber("10")).toBe(10);
  });

  it("adds a catalog spell to a creature without duplicating an existing entry", () => {
    expect(appendCreatureSpell("Cantrips: Light, Guidance", "Fireball")).toBe("Cantrips: Light, Guidance\nFireball");
    expect(appendCreatureSpell("Cantrips: Light, Guidance", "Guidance")).toBe("Cantrips: Light, Guidance");
    expect(creatureHasSpell("1st level: Magic Missile, Shield", "Magic Missile")).toBe(true);
  });

  it("filters the complete spell catalog by text, level, and class", () => {
    const results = filteredSpellCatalog("acid", "0", "Wizard");
    expect(results.map((spell) => spell.name)).toContain("Acid Splash");
    expect(results.every((spell) => spell.level === 0 && spell.classes.includes("Wizard"))).toBe(true);
  });

  it("derives imported Monster Manual attack and damage rolls from the action description", () => {
    const feature = normalizeFeature({
      name: "Bite",
      description: "Melee Weapon Attack: +7 to hit, reach 5 ft., one target. Hit: 7 (1d6 + 4) piercing damage plus 10 (3d6) poison damage.",
      attackBonus: null,
      damage: "",
    });
    expect(feature).toMatchObject({ attackBonus: 7, damage: "1d6 + 4 + 3d6", attackAuto: true, damageAuto: true });
  });

  it("derives saving-throw action damage and preserves manual roll overrides", () => {
    expect(inferFeatureRolls("Each creature must make a DC 13 Dexterity saving throw, taking 22 (4d10) fire damage on a failed save.")).toMatchObject({
      attackBonus: null,
      damage: "4d10",
    });
    expect(normalizeFeature({ description: "Melee Weapon Attack: +7 to hit. Hit: 7 (1d6 + 4) damage.", attackBonus: 9, damage: "2d8+5" })).toMatchObject({
      attackBonus: 9,
      damage: "2d8 + 5",
      attackAuto: false,
      damageAuto: false,
    });
    expect(normalizeFeature({ description: "Melee Weapon Attack: +7 to hit. Hit: 7 (1d6 + 4) damage.", attackBonus: null, damage: "", attackAuto: false, damageAuto: false })).toMatchObject({
      attackBonus: null,
      damage: "",
    });
  });

  it("normalizes optional action charges without adding them to ordinary attacks", () => {
    expect(normalizeFeature({ name: "Claw" }).chargesEnabled).toBe(false);
    expect(normalizeFeature({ chargesEnabled: true, chargesMax: 3, chargesCurrent: 9, chargeCost: 2 })).toMatchObject({
      chargesEnabled: true,
      chargesMax: 3,
      chargesCurrent: 3,
      chargeCost: 2,
    });
  });
});
