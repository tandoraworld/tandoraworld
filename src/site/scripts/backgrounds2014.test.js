import { describe, expect, it } from "vitest";
import { BACKGROUNDS_2014, applyBackgroundTraining2014, backgroundRules2014 } from "./backgrounds2014.js";

describe("2014 background mechanics", () => {
  it("provides complete mechanical records for every standard option", () => {
    expect(BACKGROUNDS_2014.length).toBeGreaterThanOrEqual(13);
    for (const background of BACKGROUNDS_2014) {
      expect(background.feature).toBeTruthy();
      expect(background.skills).toHaveLength(2);
      expect(background.description.length).toBeGreaterThan(80);
      expect(background.equipment).toBeTruthy();
    }
  });

  it("applies a selected background without removing existing training", () => {
    const result = applyBackgroundTraining2014(
      { tools: ["Herbalism kit"], languages: ["Elvish"] },
      { athletics: { proficiency: 0, mode: "normal" } },
      "Soldier",
    );
    expect(result.skills.athletics.proficiency).toBe(1);
    expect(result.skills.intimidation.proficiency).toBe(1);
    expect(result.training.tools).toContain("Herbalism kit");
    expect(result.training.tools).toContain("Vehicles (land)");
    expect(backgroundRules2014("soldier").feature).toBe("Military Rank");
  });
});
