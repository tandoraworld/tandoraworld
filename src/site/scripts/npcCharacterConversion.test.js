import { describe, expect, it } from "vitest";
import { characterSheetFromNpc, npcFromCharacterSheet } from "./npcCharacterConversion.js";

describe("NPC character-sheet conversion", () => {
  it("carries identity, vitals, actions, spells, and features into a player-style sheet", () => {
    const base = { identity: {}, vitals: {}, abilities: {}, training: {}, spells: [], attacks: [], customFeatures: [], bioEntries: [], notes: "" };
    const result = characterSheetFromNpc({
      name: "Captain Vey", kind: "npc", className: "Fighter", level: 5, maximumHp: 44, currentHp: 31,
      abilities: { strength: 16 }, spells: "Light, Command", actions: [{ name: "Longsword", attackBonus: 6, damage: "1d8 + 3", description: "Melee attack" }],
      traits: [{ name: "Brave", description: "Advantage against fear." }],
    }, base);
    expect(result.identity).toMatchObject({ name: "Captain Vey", className: "Fighter", level: 5 });
    expect(result.vitals).toMatchObject({ maxHp: 44, currentHp: 31 });
    expect(result.attacks[0]).toMatchObject({ name: "Longsword", attackBonus: 6, damage: "1d8 + 3" });
    expect(result.spells.map((spell) => spell.name)).toEqual(["Light", "Command"]);
    expect(result.customFeatures[0].name).toBe("Brave");
  });

  it("carries full-sheet changes back into the linked bestiary record", () => {
    const sheet = {
      identity: { name: "Captain Vey", className: "Fighter", level: 6 },
      vitals: { armorClass: 17, maxHp: 52, currentHp: 38, tempHp: 4, speed: 30, initiative: 2, passivePerception: 13, proficiencyBonus: 3 },
      abilities: { strength: 18 }, training: { background: "Soldier" }, conditions: ["Poisoned"],
      spells: [{ name: "Command" }], spellSlots: [{ max: 4, used: 1 }], inventory: [{ name: "Potion", quantity: 2 }],
      attacks: [{ id: "sword", name: "Longsword", attackBonus: 7, damage: "1d8 + 4", notes: "Melee attack" }],
      customFeatures: [{ id: "brave", name: "Brave", description: "Advantage against fear.", npcSourceGroup: "traits" }],
      bioEntries: [], notes: "Loyal to the crown.",
    };
    const result = npcFromCharacterSheet(sheet, { kind: "npc", activeRoster: true });
    expect(result).toMatchObject({ name: "Captain Vey", level: 6, maximumHp: 52, currentHp: 38, activeRoster: false });
    expect(result.actions[0]).toMatchObject({ name: "Longsword", attackBonus: 7, damage: "1d8 + 4" });
    expect(result.traits[0].name).toBe("Brave");
    expect(result.inventory).toContain("Potion ×2");
  });
});
