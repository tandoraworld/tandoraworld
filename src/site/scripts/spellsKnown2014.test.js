import { describe, expect, it } from "vitest";
import { spellbookCountingSummary, spellsKnownLimit2014 } from "./spellsKnown2014.js";

describe("2014 spells-known calculations", () => {
  it("calculates known-caster limits", () => {
    expect(spellsKnownLimit2014({ className: "Sorcerer", level: 6 })).toMatchObject({ mode: "known", leveled: 7, cantrips: 5 });
    expect(spellsKnownLimit2014({ className: "Ranger", level: 5 })).toMatchObject({ mode: "known", leveled: 4, cantrips: 0 });
  });

  it("reports prepared caster capacity", () => {
    expect(spellsKnownLimit2014({ className: "Cleric", level: 6, spellcastingModifier: 3 })).toMatchObject({ mode: "prepared", prepared: 9, cantrips: 3 });
  });

  it("does not count always-prepared or explicitly free feature spells", () => {
    const summary = spellbookCountingSummary([
      { name: "Hex", level: 1 },
      { name: "Burning Hands", level: 1, alwaysPreparedSource: "Domain" },
      { name: "Detect Magic", level: 1, countsAgainstKnown: false },
    ]);
    expect(summary).toMatchObject({ leveled: 1, total: 3 });
  });
});
