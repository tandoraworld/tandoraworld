import { describe, expect, it } from "vitest";
import { SPELL_CATALOG } from "./catalog2014.js";
import { CLERIC_DOMAIN_SPELLS_2014, clericDomainSpellDescription, clericDomainSpellsAtLevel } from "./clericDomainSpells2014.js";

const key = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

describe("2014 cleric domain spells", () => {
  it("lists the full selected domain progression in the feature description", () => {
    const description = clericDomainSpellDescription("Life Domain");
    expect(description).toContain("Cleric 1: Bless, Cure Wounds");
    expect(description).toContain("Cleric 9: Mass Cure Wounds, Raise Dead");
  });

  it("returns only domain spells unlocked at the cleric's current level", () => {
    expect(clericDomainSpellsAtLevel("Tempest Domain", 4).map((spell) => spell.name)).toEqual([
      "Fog Cloud", "Thunderwave", "Gust of Wind", "Shatter",
    ]);
  });

  it("includes the supported expanded 2014 domains", () => {
    expect(clericDomainSpellsAtLevel("Peace Domain", 1).map((spell) => spell.name)).toEqual(["Heroism", "Sanctuary"]);
    expect(clericDomainSpellsAtLevel("Twilight Domain", 9)).toHaveLength(10);
  });

  it("uses spell names that resolve to full catalog records", () => {
    const catalogNames = new Set(SPELL_CATALOG.map((spell) => key(spell.name)));
    const missing = Object.values(CLERIC_DOMAIN_SPELLS_2014)
      .flatMap((rows) => rows.flatMap(([, ...spells]) => spells))
      .filter((name) => !catalogNames.has(key(name)));
    expect([...new Set(missing)]).toEqual([]);
  });
});
