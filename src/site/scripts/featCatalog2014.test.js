import { describe, expect, it } from "vitest";
import { FEAT_CATALOG, featPlainText, featRecord } from "./featCatalog2014.js";

describe("2014 feat catalog", () => {
  it("contains every portal feat with structured benefits", () => {
    expect(FEAT_CATALOG).toHaveLength(70);
    expect(FEAT_CATALOG.every((entry) => entry.name && entry.source && entry.summary && entry.benefits.length)).toBe(true);
  });

  it("includes prerequisites and complete mechanical details", () => {
    expect(featRecord("War Caster")).toMatchObject({ prerequisite: "Ability to cast at least one spell" });
    expect(featPlainText("Lucky")).toContain("3 luck points");
    expect(featPlainText("Sharpshooter")).toContain("−5");
    expect(featPlainText("Tough")).toContain("twice your character level");
  });
});
