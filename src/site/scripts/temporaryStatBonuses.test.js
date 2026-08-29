import { describe, expect, it } from "vitest";
import { combinedActiveStatBonuses, normalizeTemporaryStatBonuses } from "./temporaryStatBonuses.js";

describe("temporary stat bonuses", () => {
  it("normalizes legacy records safely", () => {
    expect(normalizeTemporaryStatBonuses()).toMatchObject({ enabled: false, active: false });
  });

  it("stacks active item and feature bonuses", () => {
    const result = combinedActiveStatBonuses([
      { name: "Arcane ring", quantity: 1, statBonuses: { enabled: true, active: true, values: { spellSaveDc: 2 } } },
      { name: "Ward", statBonuses: { enabled: true, active: true, values: { armorClass: 3, spellSaveDc: 1 } } },
    ]);
    expect(result.totals).toMatchObject({ armorClass: 3, spellSaveDc: 3 });
    expect(result.sources).toEqual(["Arcane ring", "Ward"]);
  });

  it("ignores inactive, depleted, and unavailable sources", () => {
    const result = combinedActiveStatBonuses([
      { name: "Off", statBonuses: { enabled: true, active: false, values: { armorClass: 5 } } },
      { name: "Empty", quantity: 0, statBonuses: { enabled: true, active: true, values: { armorClass: 5 } } },
      { name: "Stored", available: false, statBonuses: { enabled: true, active: true, values: { armorClass: 5 } } },
    ]);
    expect(result.totals.armorClass).toBe(0);
  });
});
