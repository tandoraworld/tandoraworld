import { describe, expect, it } from "vitest";
import { deathSaveOutcomeForRoll, deathSaveTotals, privateDeathSaveResponse } from "./privateDeathSaves.js";

describe("private death-save rules", () => {
  it.each([
    [20, "critical-success", 3],
    [10, "success", 1],
    [9, "failure", 1],
    [1, "critical-failure", 2],
  ])("maps a natural %i to %s", (roll, outcome, marks) => {
    expect(deathSaveOutcomeForRoll(roll)).toMatchObject({ roll, outcome, marks });
  });

  it("keeps each character's private tally separate", () => {
    const history = [
      { sheet_id: "arshes", outcome: "success", marks: 1 },
      { sheet_id: "arshes", outcome: "critical-failure", marks: 2 },
      { sheet_id: "creaigh", outcome: "critical-success", marks: 3 },
    ];
    expect(deathSaveTotals(history, "arshes")).toEqual({ successes: 1, failures: 2 });
    expect(deathSaveTotals(history, "creaigh")).toEqual({ successes: 3, failures: 0 });
  });

  it("shows only the code when the DM keeps the result hidden", () => {
    expect(privateDeathSaveResponse({ code_message: "Dead men tell no tales", natural_roll: null, outcome: null }))
      .toEqual({ message: "Dead men tell no tales", rollKind: "" });
  });

  it("shows the d20, outcome, and code only when the server returns them", () => {
    expect(privateDeathSaveResponse({ code_message: "Long live the Black Pearl", natural_roll: 20, outcome: "critical-success" }))
      .toEqual({ message: "d20 → 20 · Natural 20 · regains 1 HP · Long live the Black Pearl", rollKind: "critical-success" });
  });
});
