import { describe, expect, it } from "vitest";
import { backlashOutcomeForRoll, normalizeBacklashConfig } from "./backlashRules.js";

describe("custom backlash tables", () => {
  it("normalizes a custom dice table", () => {
    const config = normalizeBacklashConfig({ backlashRollFormula: "1d6", backlashOutcomes: [{ match: "1-2", description: "Arc" }] });
    expect(config.backlashRollFormula).toBe("1d6");
    expect(config.backlashOutcomes[0]).toMatchObject({ match: "1-2", description: "Arc" });
  });

  it("matches exact, range, comma, and open-ended results", () => {
    const outcomes = [
      { match: "1", label: "One" },
      { match: "2-3", label: "Middle" },
      { match: "4,5", label: "Pair" },
      { match: "6+", label: "High" },
    ];
    expect(backlashOutcomeForRoll(outcomes, 1)?.label).toBe("One");
    expect(backlashOutcomeForRoll(outcomes, 3)?.label).toBe("Middle");
    expect(backlashOutcomeForRoll(outcomes, 5)?.label).toBe("Pair");
    expect(backlashOutcomeForRoll(outcomes, 9)?.label).toBe("High");
  });
});
