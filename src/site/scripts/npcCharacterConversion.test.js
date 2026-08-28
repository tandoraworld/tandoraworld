import { describe, expect, it } from "vitest";
import { characterSheetFromNpc } from "./npcCharacterConversion.js";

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
});
