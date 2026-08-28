import { describe, expect, it } from "vitest";
import { BESTIARY_TESTING } from "./bestiary.js";

const { normalizeCreature, blankCreature, parseDiceExpression, crNumber } = BESTIARY_TESTING;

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
    expect(creature.actions[0].damage).toBe("2d6+3+1d6");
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

  it("sorts fractional challenge ratings numerically", () => {
    expect(crNumber("1/4")).toBe(0.25);
    expect(crNumber("10")).toBe(10);
  });
});
