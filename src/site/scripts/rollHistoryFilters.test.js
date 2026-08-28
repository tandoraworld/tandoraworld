import { describe, expect, it } from "vitest";
import { isCreatureRoll, rollHistorySummary, visibleRollHistory } from "./rollHistoryFilters.js";

describe("roll history creature filter", () => {
  const rolls = [
    { id: "pc", actorType: "character", sheetId: "sheet-1" },
    { id: "monster", actorType: "creature", creatureId: "creature-1", sheetId: null },
    { id: "legacy-creature", creatureId: "creature-2", sheetId: null },
  ];

  it("recognizes explicit and compatible creature entries", () => {
    expect(isCreatureRoll(rolls[0])).toBe(false);
    expect(isCreatureRoll(rolls[1])).toBe(true);
    expect(isCreatureRoll(rolls[2])).toBe(true);
  });

  it("hides only creature rolls", () => {
    expect(visibleRollHistory(rolls, false).map((entry) => entry.id)).toEqual(["pc"]);
    expect(rollHistorySummary(rolls, false)).toMatchObject({ visibleCount: 1, hiddenCreatureCount: 2 });
  });
});
