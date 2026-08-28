import { describe, expect, it } from "vitest";
import { normalizeSpellCastingFields, resolveSpellCastingPlan, suggestedMonkKiCost } from "./spellCastingResources.js";

describe("spell casting resources", () => {
  it("uses slots for ordinary leveled spells and no resource for cantrips", () => {
    expect(resolveSpellCastingPlan({ spell: { name: "Fireball", level: 3 }, className: "Wizard" }).kind).toBe("slots");
    expect(resolveSpellCastingPlan({ spell: { name: "Minor Illusion", level: 0 }, className: "Monk" }).kind).toBe("free");
  });

  it("automatically associates Monk spells with Ki", () => {
    expect(resolveSpellCastingPlan({ spell: { name: "Burning Hands", level: 1 }, className: "Monk", subclass: "Way of the Four Elements" }))
      .toMatchObject({ kind: "ki", cost: 2, automatic: true });
    expect(suggestedMonkKiCost({ name: "Hold Person", level: 2 }, "Way of the Four Elements")).toBe(3);
  });

  it("uses the Shadow Arts two-Ki cost and permits a DM override", () => {
    expect(resolveSpellCastingPlan({ spell: { name: "Darkness", level: 2 }, className: "Monk", subclass: "Way of Shadow" }))
      .toMatchObject({ kind: "ki", cost: 2 });
    expect(resolveSpellCastingPlan({ spell: { name: "Darkness", level: 2, castingResource: "ki", resourceCost: 4 }, className: "Monk" }))
      .toMatchObject({ kind: "ki", cost: 4, automatic: false });
  });

  it("normalizes saved per-spell resource settings safely", () => {
    expect(normalizeSpellCastingFields({ castingResource: "ki", resourceCost: "3" })).toEqual({ castingResource: "ki", resourceCost: 3 });
    expect(normalizeSpellCastingFields({ castingResource: "unknown", resourceCost: -2 })).toEqual({ castingResource: "auto", resourceCost: 0 });
  });
});
