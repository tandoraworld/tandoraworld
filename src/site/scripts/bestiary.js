import { SPELL_CATALOG } from "./catalog2014.js";

const ABILITIES = [
  ["strength", "STR"], ["dexterity", "DEX"], ["constitution", "CON"],
  ["intelligence", "INT"], ["wisdom", "WIS"], ["charisma", "CHA"],
];

const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
const CREATURE_TYPES = [
  "Aberration", "Beast", "Celestial", "Construct", "Dragon", "Elemental", "Fey",
  "Fiend", "Giant", "Humanoid", "Monstrosity", "Ooze", "Plant", "Undead", "Other",
];
const CONDITIONS = [
  "Blinded", "Charmed", "Deafened", "Frightened", "Grappled", "Incapacitated",
  "Invisible", "Paralyzed", "Petrified", "Poisoned", "Prone", "Restrained",
  "Stunned", "Unconscious",
];
const FEATURE_GROUPS = [
  ["traits", "Traits"],
  ["actions", "Actions"],
  ["bonusActions", "Bonus Actions"],
  ["reactions", "Reactions"],
  ["legendaryActions", "Legendary Actions"],
  ["lairActions", "Lair Actions"],
];

const $ = (id) => document.getElementById(id);
const deepCopy = (value) => globalThis.structuredClone ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const entryId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const numberValue = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const wholeNumber = (value, fallback = 0) => Math.floor(numberValue(value, fallback));
const abilityModifier = (score) => Math.floor((numberValue(score, 10) - 10) / 2);
const signed = (value) => `${Number(value) >= 0 ? "+" : ""}${Number(value) || 0}`;
const catalogKey = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function spellLevelLabel(level) {
  return Number(level) === 0 ? "Cantrip" : `Level ${Number(level)}`;
}

function creatureHasSpell(spellText, spellName) {
  const wanted = catalogKey(spellName);
  return String(spellText || "")
    .split(/[,;\n]+/)
    .some((entry) => catalogKey(entry.replace(/^.*?:\s*/, "")) === wanted);
}

function appendCreatureSpell(spellText, spellName) {
  const current = String(spellText || "").trim();
  if (creatureHasSpell(current, spellName)) return current;
  return `${current}${current ? "\n" : ""}${spellName}`;
}

function filteredSpellCatalog(query = "", level = "", className = "") {
  const terms = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  return SPELL_CATALOG.filter((spell) => {
    if (level !== "" && Number(spell.level) !== Number(level)) return false;
    if (className && !(spell.classes || []).includes(className)) return false;
    if (!terms.length) return true;
    const haystack = [spell.name, spell.school, spell.description, spell.components, spell.material, spell.classes?.join(" ")].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

function parseBonusEntries(value) {
  return String(value || "")
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const trailing = item.match(/^(.+?)\s*([+\-−]\s*\d+)$/);
      const leading = item.match(/^([+\-−]\s*\d+)\s+(.+)$/);
      const match = trailing || leading;
      if (!match) return null;
      const name = (trailing ? match[1] : match[2]).trim();
      const bonusText = (trailing ? match[2] : match[1]).replace(/−/g, "-").replace(/\s+/g, "");
      return name ? { name, bonus: Number(bonusText) || 0 } : null;
    })
    .filter(Boolean);
}

function savingThrowBonus(data, key, label) {
  const aliases = [key.toLowerCase(), label.toLowerCase(), key.slice(0, 3).toLowerCase()];
  const configured = parseBonusEntries(data.saves).find((entry) => aliases.includes(entry.name.toLowerCase()));
  return configured ? configured.bonus : abilityModifier(data.abilities[key]);
}

function node(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== "") element.textContent = text;
  return element;
}

function normalizeDiceFormula(value) {
  return String(value || "")
    .replace(/[−–—]/g, "-")
    .replace(/\s*([+\-])\s*/g, " $1 ")
    .replace(/\s+/g, " ")
    .trim();
}

function inferFeatureRolls(description = "") {
  const text = String(description || "");
  const attack = text.match(/\b(?:Melee|Ranged|Melee or Ranged)\s+(?:Weapon|Spell)\s+Attack:\s*([+\-−]\s*\d+)\s*to hit/i);
  const attackBonus = attack ? Number(attack[1].replace(/−/g, "-").replace(/\s+/g, "")) : null;
  const damageSource = text.match(/\bHit:\s*([\s\S]*?)(?=\n\n|\b(?:A creature|The target|Each creature)\b[^.]*?must\b|$)/i)?.[1] || text;
  const parenthetical = [...damageSource.matchAll(/\((\d+d\d+(?:\s*[+\-−]\s*\d+)*)\)/gi)].map((match) => normalizeDiceFormula(match[1]));
  const formulas = parenthetical.length
    ? parenthetical
    : [...damageSource.matchAll(/\b(\d+d\d+(?:\s*[+\-−]\s*\d+)*)\b/gi)].map((match) => normalizeDiceFormula(match[1]));
  const unique = [...new Set(formulas.filter(Boolean))];
  return { attackBonus, damage: unique.join(" + "), damageParts: unique };
}

function normalizeFeature(entry = {}) {
  const description = String(entry.description || "");
  const inferred = inferFeatureRolls(description);
  const attackValue = entry.attackBonus;
  const attackIsBlank = attackValue === null || attackValue === undefined || attackValue === "";
  const damageIsBlank = !String(entry.damage || "").trim();
  const attackAuto = entry.attackAuto === true || (entry.attackAuto !== false && attackIsBlank);
  const damageAuto = entry.damageAuto === true || (entry.damageAuto !== false && damageIsBlank);
  const chargesMaximum = Math.max(1, wholeNumber(entry.chargesMax, 1));
  return {
    id: String(entry.id || entryId()),
    name: String(entry.name || "New feature"),
    description,
    attackBonus: attackAuto ? inferred.attackBonus : (attackIsBlank ? null : wholeNumber(attackValue)),
    damage: damageAuto ? inferred.damage : (damageIsBlank ? "" : normalizeDiceFormula(entry.damage)),
    attackAuto,
    damageAuto,
    rollMode: ["normal", "advantage", "disadvantage"].includes(entry.rollMode) ? entry.rollMode : "normal",
    chargesEnabled: entry.chargesEnabled === true,
    chargesMax: chargesMaximum,
    chargesCurrent: Math.max(0, Math.min(chargesMaximum, wholeNumber(entry.chargesCurrent, chargesMaximum))),
    chargeCost: Math.max(1, wholeNumber(entry.chargeCost, 1)),
    chargeRecharge: String(entry.chargeRecharge || "Manual"),
    chargeNotes: String(entry.chargeNotes || ""),
  };
}

function blankCreature(kind = "npc", mode = "quick") {
  const label = kind === "npc" ? "New NPC" : "New Monster";
  return {
    name: label,
    kind,
    mode,
    source: "Tandora custom",
    size: "Medium",
    type: kind === "npc" ? "Humanoid" : "Monstrosity",
    alignment: "",
    challengeRating: "",
    race: "",
    subrace: "",
    className: "",
    subclass: "",
    level: 1,
    background: "",
    inventory: "",
    proficiencyBonus: 2,
    armorClass: 10,
    armorDetail: "",
    maximumHp: 10,
    currentHp: 10,
    temporaryHp: 0,
    hitDice: "",
    speed: "30 ft.",
    initiative: 0,
    passivePerception: 10,
    abilities: Object.fromEntries(ABILITIES.map(([key]) => [key, 10])),
    saves: "",
    skills: "",
    vulnerabilities: "",
    resistances: "",
    immunities: "",
    conditionImmunities: "",
    senses: "",
    languages: "",
    conditions: [],
    traits: [],
    actions: [normalizeFeature({ name: "Basic Attack" })],
    bonusActions: [],
    reactions: [],
    legendaryActions: [],
    lairActions: [],
    spells: "",
    spellSlots: [],
    description: "",
    notes: "",
    shareRolls: false,
    activeRoster: false,
  };
}

function normalizeCreature(data = {}, kind = "monster", mode = "full") {
  const base = blankCreature(kind, mode);
  const result = { ...base, ...deepCopy(data || {}) };
  result.name = String(result.name || base.name).slice(0, 180);
  result.kind = result.kind === "npc" ? "npc" : "monster";
  result.mode = result.mode === "quick" ? "quick" : "full";
  result.source = String(result.source || "Tandora custom");
  result.size = String(result.size || "Medium");
  result.type = String(result.type || "");
  result.alignment = String(result.alignment || "");
  result.challengeRating = String(result.challengeRating || "");
  for (const key of ["level", "proficiencyBonus", "armorClass", "maximumHp", "currentHp", "temporaryHp", "initiative", "passivePerception"]) {
    result[key] = wholeNumber(result[key], base[key]);
  }
  result.maximumHp = Math.max(1, result.maximumHp);
  result.level = Math.max(1, Math.min(20, result.level));
  result.currentHp = Math.max(0, Math.min(result.maximumHp, result.currentHp));
  result.temporaryHp = Math.max(0, result.temporaryHp);
  result.abilities = Object.fromEntries(ABILITIES.map(([key]) => [key, Math.max(1, wholeNumber(result.abilities?.[key], 10))]));
  result.conditions = Array.isArray(result.conditions) ? [...new Set(result.conditions.map(String).filter(Boolean))] : [];
  for (const [key] of FEATURE_GROUPS) result[key] = Array.isArray(result[key]) ? result[key].map(normalizeFeature) : [];
  result.spellSlots = Array.isArray(result.spellSlots) ? result.spellSlots.map((value) => Math.max(0, wholeNumber(value))) : [];
  result.shareRolls = result.shareRolls === true;
  result.activeRoster = result.activeRoster === true;
  return result;
}

function crNumber(value) {
  const text = String(value || "").trim();
  const fraction = text.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : -1;
}

function parseDiceExpression(expression) {
  const compact = String(expression || "").replace(/[−–—]/g, "-").replace(/\s+/g, "");
  if (!compact || !/^[+\-]?\d*(?:d\d+)?(?:[+\-]\d*(?:d\d+)?)*$/i.test(compact)) return null;
  const pieces = compact.match(/[+\-]?[^+\-]+/g) || [];
  const terms = [];
  let totalDice = 0;
  for (const piece of pieces) {
    const sign = piece.startsWith("-") ? -1 : 1;
    const body = piece.replace(/^[+\-]/, "");
    const die = body.match(/^(\d*)d(\d+)$/i);
    if (die) {
      const count = Number(die[1]) || 1;
      const sides = Number(die[2]);
      if (count < 1 || count > 100 || sides < 2 || sides > 1000) return null;
      totalDice += count;
      if (totalDice > 100) return null;
      terms.push({ type: "dice", sign, count, sides });
    } else if (/^\d+$/.test(body)) {
      terms.push({ type: "number", sign, value: Number(body) });
    } else return null;
  }
  return terms.some((term) => term.type === "dice") ? terms : null;
}

function rollDiceTerms(terms) {
  let total = 0;
  const detail = terms.map((term, index) => {
    const prefix = index === 0 ? (term.sign < 0 ? "−" : "") : (term.sign < 0 ? " − " : " + ");
    if (term.type === "number") {
      total += term.sign * term.value;
      return `${prefix}${term.value}`;
    }
    const rolls = Array.from({ length: term.count }, () => 1 + Math.floor(Math.random() * term.sides));
    total += term.sign * rolls.reduce((sum, roll) => sum + roll, 0);
    return `${prefix}${term.count}d${term.sides} [${rolls.join(", ")}]`;
  }).join("");
  return { total, detail };
}

function searchableCreature(data, fallback = {}) {
  const featureNames = FEATURE_GROUPS.flatMap(([key]) => (data[key] || []).map((item) => item.name));
  return [data.name, data.type, data.challengeRating, data.source, data.alignment, fallback.creature_type, ...featureNames]
    .join(" ").toLowerCase();
}

export const BESTIARY_TESTING = {
  normalizeCreature, blankCreature, parseDiceExpression, parseBonusEntries, savingThrowBonus, crNumber,
  creatureHasSpell, appendCreatureSpell, filteredSpellCatalog, normalizeFeature, inferFeatureRolls,
};

export function createBestiaryController({
  getSupabase,
  getCurrentUser,
  isDm,
  isPhysicalDice,
  notify,
  onRoll,
  onPhysicalRoll,
  onConvertToCharacterSheet,
  onDeleteCreature,
  isCreatureLinked = () => false,
}) {
  const elements = {
    toggle: $("bestiary-toggle"), backdrop: $("bestiary-backdrop"), panel: $("bestiary-panel"), close: $("bestiary-close"),
    saveState: $("bestiary-save-state"), search: $("bestiary-search"), kindFilter: $("bestiary-kind-filter"),
    typeFilter: $("bestiary-type-filter"), crFilter: $("bestiary-cr-filter"), newKind: $("bestiary-new-kind"),
    newQuick: $("bestiary-new-quick"), newFull: $("bestiary-new-full"), tabCreatures: $("bestiary-tab-creatures"),
    tabTemplates: $("bestiary-tab-templates"), resultsLabel: $("bestiary-results-label"), resultsCount: $("bestiary-results-count"),
    results: $("bestiary-results"), detail: $("bestiary-detail"),
    activeRoster: $("dm-creature-roster"), activeRosterCount: $("dm-creature-roster-count"),
    activeRosterList: $("dm-creature-roster-list"), activeRosterEmpty: $("dm-creature-roster-empty"),
    activeController: $("dm-creature-controller"),
  };

  let enabled = false;
  let loaded = false;
  let templates = [];
  let creatures = [];
  let activeTab = "creatures";
  let selectedType = "";
  let selectedId = "";
  let selectedActiveId = "";
  let editing = false;
  let dirty = false;
  let saving = false;
  let revision = 0;
  let saveTimer;
  let realtimeChannel;
  let lastLocalSaveAt = 0;
  let loadingPromise;

  function setSaveState(text, state = "saved") {
    elements.saveState.textContent = text;
    elements.saveState.dataset.state = state;
  }

  function showPlaceholder(title = "Build someone—or something.", message = "Choose a saved creature, browse a Monster Manual template, or start a quick or full build above.") {
    elements.detail.replaceChildren();
    const wrap = node("div", "bestiary-placeholder");
    wrap.append(node("span", "", "✦"), node("h3", "", title), node("p", "", message));
    elements.detail.append(wrap);
  }

  function selectedCreature() {
    return selectedType === "creature" ? creatures.find((record) => record.id === selectedId) : null;
  }

  function selectedTemplate() {
    return selectedType === "template" ? templates.find((record) => record.id === selectedId) : null;
  }

  function markDirty() {
    if (!selectedCreature()) return;
    dirty = true;
    revision += 1;
    setSaveState("Unsaved creature changes", "saving");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void saveActive(), 800);
  }

  async function saveActive() {
    const record = selectedCreature();
    if (!record || !dirty) return true;
    if (saving) {
      await new Promise((resolve) => setTimeout(resolve, 80));
      return saveActive();
    }
    const saveRevision = revision;
    saving = true;
    setSaveState("Saving creature…", "saving");
    const client = getSupabase();
    const { data, error } = await client.from("dm_creatures").update({
      name: record.data.name,
      creature_kind: record.data.kind,
      build_mode: record.data.mode,
      data: record.data,
      updated_by: getCurrentUser()?.id || null,
    }).eq("id", record.id).select("*").single();
    saving = false;
    if (error) {
      setSaveState("Creature not saved", "error");
      notify(error.message || "The creature could not be saved.");
      return false;
    }
    record.name = data.name;
    record.creature_kind = data.creature_kind;
    record.build_mode = data.build_mode;
    record.updated_at = data.updated_at;
    record.updated_by = data.updated_by;
    lastLocalSaveAt = Date.now();
    if (saveRevision === revision) {
      dirty = false;
      setSaveState("All creature changes saved");
    } else {
      setSaveState("Saving newer creature changes…", "saving");
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => void saveActive(), 120);
    }
    renderList();
    renderActiveRoster();
    return true;
  }

  function optionSelect(values, current, onChange, { placeholder = "Choose…" } = {}) {
    const select = document.createElement("select");
    if (placeholder !== null) {
      const empty = document.createElement("option"); empty.value = ""; empty.textContent = placeholder; select.append(empty);
    }
    for (const value of values) {
      const option = document.createElement("option"); option.value = value; option.textContent = value; select.append(option);
    }
    select.value = current;
    if (current && ![...select.options].some((option) => option.value === current)) {
      const custom = document.createElement("option"); custom.value = current; custom.textContent = current; select.append(custom); select.value = current;
    }
    select.addEventListener("change", () => onChange(select.value, select));
    return select;
  }

  function editorField(labelText, value, onChange, options = {}) {
    const label = node("label", options.className || "bestiary-field");
    label.append(node("span", "", labelText));
    let control;
    if (options.options) {
      control = optionSelect(options.options, String(value ?? ""), (next) => onChange(next), { placeholder: options.placeholder ?? "Choose…" });
    } else if (options.textarea) {
      control = document.createElement("textarea");
      control.rows = options.rows || 3;
      control.wrap = "soft";
      control.value = String(value ?? "");
      control.placeholder = options.placeholder || "";
      control.addEventListener("input", () => onChange(control.value, control));
    } else {
      control = document.createElement("input");
      control.type = options.type || "text";
      control.value = value ?? "";
      if (options.type === "number") control.inputMode = "numeric";
      if (options.min !== undefined) control.min = String(options.min);
      if (options.max !== undefined) control.max = String(options.max);
      control.placeholder = options.placeholder || "";
      control.addEventListener("input", () => onChange(options.type === "number" ? numberValue(control.value) : control.value, control));
    }
    label.append(control);
    return label;
  }

  function section(title, subtitle = "") {
    const wrapper = node("section", "bestiary-sheet-section");
    const header = node("header", "bestiary-sheet-section-heading");
    const copy = node("div");
    copy.append(node("h3", "", title));
    if (subtitle) copy.append(node("small", "", subtitle));
    header.append(copy);
    wrapper.append(header);
    return { wrapper, header };
  }

  function renderSpellCatalogBrowser(data, spellControl) {
    const browser = document.createElement("details");
    browser.className = "bestiary-spell-browser";
    const summary = node("summary", "", "Browse Tandora’s full spellbook");
    const intro = node("p", "bestiary-spell-browser-intro", "Search all complete 2014/legacy spell records, read the rules, then add a spell directly to this creature.");
    const filters = node("div", "bestiary-spell-browser-filters");
    const search = document.createElement("input");
    search.type = "search";
    search.placeholder = "Search name, effect, component…";
    search.setAttribute("aria-label", "Search the spell catalog");
    const level = document.createElement("select");
    level.setAttribute("aria-label", "Filter spells by level");
    level.append(new Option("All levels", ""), new Option("Cantrips", "0"));
    for (let spellLevel = 1; spellLevel <= 9; spellLevel += 1) level.append(new Option(`Level ${spellLevel}`, String(spellLevel)));
    const className = document.createElement("select");
    className.setAttribute("aria-label", "Filter spells by class");
    const classes = [...new Set(SPELL_CATALOG.flatMap((spell) => spell.classes || []))].sort();
    className.append(new Option("All classes", ""), ...classes.map((name) => new Option(name, name)));
    filters.append(search, level, className);

    const layout = node("div", "bestiary-spell-browser-layout");
    const resultsPane = node("section", "bestiary-spell-browser-results");
    const count = node("small", "bestiary-spell-browser-count");
    const results = node("div", "bestiary-spell-browser-list");
    resultsPane.append(count, results);
    const detail = node("article", "bestiary-spell-browser-detail");
    layout.append(resultsPane, detail);

    let selectedSpell = null;

    const renderDetail = () => {
      detail.replaceChildren();
      if (!selectedSpell) {
        detail.append(node("p", "bestiary-spell-browser-placeholder", "Choose a spell to read its complete entry."));
        return;
      }
      const heading = node("header", "bestiary-spell-detail-heading");
      const identity = node("div");
      identity.append(node("h4", "", selectedSpell.name), node("small", "", `${spellLevelLabel(selectedSpell.level)} · ${selectedSpell.school || "Unknown school"}`));
      const add = node("button", "button button--secondary", creatureHasSpell(data.spells, selectedSpell.name) ? "Already added" : "Add to creature");
      add.type = "button";
      add.disabled = creatureHasSpell(data.spells, selectedSpell.name);
      add.addEventListener("click", () => {
        data.spells = appendCreatureSpell(data.spells, selectedSpell.name);
        spellControl.value = data.spells;
        markDirty();
        notify(`${selectedSpell.name} added to ${data.name}’s spells.`);
        renderDetail();
        renderResults();
      });
      heading.append(identity, add);
      const metadata = node("div", "bestiary-spell-detail-metadata");
      for (const [label, value] of [
        ["Casting time", selectedSpell.cast], ["Range", selectedSpell.range], ["Duration", selectedSpell.duration],
        ["Components", selectedSpell.components], ["Classes", (selectedSpell.classes || []).join(", ")],
      ]) {
        const item = node("div"); item.append(node("span", "", label), node("strong", "", value || "—")); metadata.append(item);
      }
      const description = node("p", "bestiary-spell-detail-description", selectedSpell.description || "No description available.");
      detail.append(heading, metadata);
      if (selectedSpell.material) detail.append(node("p", "bestiary-spell-detail-note", `Material: ${selectedSpell.material}`));
      detail.append(description);
      if (selectedSpell.upcast) detail.append(node("p", "bestiary-spell-detail-note", `At higher levels: ${selectedSpell.upcast}`));
    };

    const renderResults = () => {
      const matches = filteredSpellCatalog(search.value, level.value, className.value);
      count.textContent = `${matches.length} spell${matches.length === 1 ? "" : "s"} found${matches.length > 80 ? " · showing first 80" : ""}`;
      results.replaceChildren();
      if (!matches.some((spell) => spell === selectedSpell)) selectedSpell = matches[0] || null;
      for (const spell of matches.slice(0, 80)) {
        const button = node("button", `bestiary-spell-result${spell === selectedSpell ? " is-selected" : ""}`);
        button.type = "button";
        const copy = node("span"); copy.append(node("strong", "", spell.name), node("small", "", `${spellLevelLabel(spell.level)} · ${spell.school || "Unknown school"}`));
        const added = creatureHasSpell(data.spells, spell.name);
        button.append(copy, node("b", added ? "is-added" : "", added ? "Added" : "+"));
        button.addEventListener("click", () => { selectedSpell = spell; renderResults(); renderDetail(); });
        results.append(button);
      }
      if (!matches.length) results.append(node("p", "bestiary-empty", "No spells match those filters."));
      renderDetail();
    };

    for (const control of [search, level, className]) control.addEventListener(control === search ? "input" : "change", renderResults);
    browser.addEventListener("toggle", () => { if (browser.open) search.focus(); });
    browser.append(summary, intro, filters, layout);
    renderResults();
    return browser;
  }

  function rollD20(label, bonus, mode, creature) {
    const normalizedMode = ["advantage", "disadvantage"].includes(mode) ? mode : "normal";
    const suffix = bonus ? ` ${bonus > 0 ? "+" : "−"} ${Math.abs(bonus)}` : "";
    if (isPhysicalDice()) {
      if (onPhysicalRoll) {
        const multiple = normalizedMode !== "normal";
        onPhysicalRoll({
          title: `${creature.name} · ${label}`,
          instructions: `${multiple ? `Roll two d20s and keep the ${normalizedMode === "advantage" ? "higher" : "lower"}` : "Roll one d20"}. The portal applies ${signed(bonus)}.`,
          fields: multiple
            ? [{ key: "first", label: "First d20", formula: "1d20", min: 1, max: 20 }, { key: "second", label: "Second d20", formula: "1d20", min: 1, max: 20 }]
            : [{ key: "first", label: "Natural d20", formula: "1d20", min: 1, max: 20 }],
          onSubmit: ({ first, second }) => {
            const die = normalizedMode === "advantage" ? Math.max(first, second) : normalizedMode === "disadvantage" ? Math.min(first, second) : first;
            const critical = die === 20 ? "critical-success" : die === 1 ? "critical-failure" : "";
            onRoll(`${label}: ${multiple ? `[${first}, ${second}] → ` : ""}${die}${suffix} = ${die + bonus}.`, {
              critical, character: creature.name, publish: creature.shareRolls, actorType: "creature", creatureId: creature.portalCreatureId,
            });
          },
        });
        return;
      }
      onRoll(`${label}: roll ${normalizedMode === "normal" ? "1d20" : "2d20"}${suffix}${normalizedMode === "advantage" ? " and keep the higher die" : normalizedMode === "disadvantage" ? " and keep the lower die" : ""}.`, {
        character: creature.name, publish: creature.shareRolls, actorType: "creature", creatureId: creature.portalCreatureId,
      });
      return;
    }
    const rolls = normalizedMode === "normal" ? [1 + Math.floor(Math.random() * 20)] : [1 + Math.floor(Math.random() * 20), 1 + Math.floor(Math.random() * 20)];
    const die = normalizedMode === "advantage" ? Math.max(...rolls) : normalizedMode === "disadvantage" ? Math.min(...rolls) : rolls[0];
    const critical = die === 20 ? "critical-success" : die === 1 ? "critical-failure" : "";
    onRoll(`${label}: ${rolls.length > 1 ? `[${rolls.join(", ")}] → ` : ""}${die}${suffix} = ${die + bonus}.`, {
      critical, character: creature.name, publish: creature.shareRolls, actorType: "creature", creatureId: creature.portalCreatureId,
    });
  }

  function rollFormula(label, expression, creature, { critical = false } = {}) {
    const terms = parseDiceExpression(expression);
    if (!terms) {
      notify(`${label || "This roll"} needs a dice formula such as 1d8 + 3.`);
      return false;
    }
    const rolledTerms = critical
      ? terms.map((term) => term.type === "dice" ? { ...term, count: term.count * 2 } : term)
      : terms;
    const criticalLabel = critical ? " critical" : "";
    if (isPhysicalDice()) {
      const instruction = critical
        ? rolledTerms.map((term, index) => {
          const prefix = index === 0 ? (term.sign < 0 ? "−" : "") : (term.sign < 0 ? " − " : " + ");
          return `${prefix}${term.type === "dice" ? `${term.count}d${term.sides}` : term.value}`;
        }).join("")
        : expression;
      if (onPhysicalRoll) {
        onPhysicalRoll({
          title: `${creature.name} · ${label}${criticalLabel}`,
          instructions: `Roll ${instruction}, add its listed modifiers, and enter the final result.`,
          fields: [{ key: "total", label: "Final result", formula: instruction }],
          onSubmit: ({ total }) => onRoll(`${label}${criticalLabel}: ${total} (physical ${instruction}).`, {
            character: creature.name, publish: creature.shareRolls, critical: critical ? "critical-success" : "", actorType: "creature", creatureId: creature.portalCreatureId,
          }),
        });
      } else {
        onRoll(`${label}${criticalLabel}: roll ${instruction}.`, {
          character: creature.name, publish: creature.shareRolls, critical: critical ? "critical-success" : "", actorType: "creature", creatureId: creature.portalCreatureId,
        });
      }
      return true;
    }
    const result = rollDiceTerms(rolledTerms);
    onRoll(`${label}${criticalLabel}: ${result.detail} = ${result.total}.`, {
      character: creature.name, publish: creature.shareRolls, critical: critical ? "critical-success" : "", actorType: "creature", creatureId: creature.portalCreatureId,
    });
    return true;
  }

  function rollDamage(feature, creature, options = {}) {
    return rollFormula(`${feature.name || "Action"} damage`, feature.damage, creature, options);
  }

  function featureHasCharges(feature) {
    return feature?.chargesEnabled === true;
  }

  function featureHasEnoughCharges(feature) {
    return !featureHasCharges(feature) || feature.chargesCurrent >= feature.chargeCost;
  }

  function adjustFeatureCharges(feature, amount, data) {
    const next = Math.max(0, Math.min(feature.chargesMax, feature.chargesCurrent + amount));
    if (next === feature.chargesCurrent) return;
    feature.chargesCurrent = next;
    markDirty();
    renderDetail();
    renderActiveRoster();
    notify(`${feature.name}: ${feature.chargesCurrent} of ${feature.chargesMax} charges remaining.`);
  }

  function renderFeatureChargeControls(feature, data, { compact = false } = {}) {
    if (!featureHasCharges(feature)) return null;
    const controls = node("div", `bestiary-feature-charges${compact ? " is-compact" : ""}`);
    const status = node("span", "bestiary-feature-charge-status", `${feature.chargesCurrent} / ${feature.chargesMax} charges`);
    const spend = node("button", "button button--secondary", `Spend ${feature.chargeCost}`); spend.type = "button";
    spend.disabled = !featureHasEnoughCharges(feature);
    spend.addEventListener("click", () => adjustFeatureCharges(feature, -feature.chargeCost, data));
    const restore = node("button", "button button--secondary", "+1"); restore.type = "button";
    restore.disabled = feature.chargesCurrent >= feature.chargesMax;
    restore.addEventListener("click", () => adjustFeatureCharges(feature, 1, data));
    controls.append(status, spend, restore);
    if (!compact && (feature.chargeRecharge || feature.chargeNotes)) {
      controls.append(node("small", "", [feature.chargeRecharge ? `Recharge: ${feature.chargeRecharge}` : "", feature.chargeNotes].filter(Boolean).join(" · ")));
    }
    return controls;
  }

  function renderDiceDesk(data, { editable = false } = {}) {
    const { wrapper, header } = section("Dice & rolls", "Uses the portal’s Digital / Physical setting and records every result in Roll History");
    wrapper.classList.add("bestiary-dice-desk");

    const modeLabel = node("label", "bestiary-dice-mode");
    modeLabel.append(node("span", "", "D20 mode"));
    const mode = optionSelect(["normal", "advantage", "disadvantage"], "normal", () => {}, { placeholder: null });
    modeLabel.append(mode);
    header.append(modeLabel);

    const status = node("div", "bestiary-dice-status");
    status.append(
      node("span", "bestiary-dice-badge", isPhysicalDice() ? "Physical dice" : "Digital dice"),
      node("small", "", editable
        ? (data.shareRolls ? "Results are shared with signed-in players." : "Results are private to the DM.")
        : "Template rolls are private to the DM."),
    );
    if (editable) {
      const sharing = node("label", "bestiary-dice-sharing");
      const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = data.shareRolls;
      checkbox.addEventListener("change", () => { data.shareRolls = checkbox.checked; markDirty(); renderDetail(); });
      sharing.append(checkbox, node("span", "", "Share digital results with players"));
      status.append(sharing);
    }
    wrapper.append(status);

    const quick = node("div", "bestiary-dice-quick");
    const initiative = node("button", "button button--primary", `Initiative ${signed(data.initiative)}`); initiative.type = "button";
    initiative.addEventListener("click", () => rollD20("Initiative", data.initiative, mode.value, data));
    quick.append(initiative);
    if (parseDiceExpression(data.hitDice)) {
      const hitDice = node("button", "button button--secondary", `Hit dice ${data.hitDice}`); hitDice.type = "button";
      hitDice.addEventListener("click", () => rollFormula("Hit dice", data.hitDice, data));
      quick.append(hitDice);
    }
    for (const die of [4, 6, 8, 10, 12, 20, 100]) {
      const preset = node("button", "bestiary-die-button", `d${die}`); preset.type = "button";
      preset.addEventListener("click", () => rollFormula(`Quick d${die}`, `1d${die}`, data));
      quick.append(preset);
    }
    wrapper.append(quick);

    const abilityHeading = node("h4", "bestiary-roll-subheading", "Ability checks & saving throws");
    const abilities = node("div", "bestiary-roll-abilities");
    for (const [key, label] of ABILITIES) {
      const modifier = abilityModifier(data.abilities[key]);
      const save = savingThrowBonus(data, key, label);
      const card = node("article", "bestiary-roll-card");
      const title = node("div"); title.append(node("strong", "", label), node("small", "", `${data.abilities[key]} · ${signed(modifier)}`));
      const buttons = node("div");
      const check = node("button", "", `Check ${signed(modifier)}`); check.type = "button";
      check.addEventListener("click", () => rollD20(`${label} check`, modifier, mode.value, data));
      const savingThrow = node("button", "", `Save ${signed(save)}`); savingThrow.type = "button";
      savingThrow.addEventListener("click", () => rollD20(`${label} saving throw`, save, mode.value, data));
      buttons.append(check, savingThrow); card.append(title, buttons); abilities.append(card);
    }
    wrapper.append(abilityHeading, abilities);

    const skills = parseBonusEntries(data.skills);
    if (skills.length) {
      const skillSection = node("div", "bestiary-roll-group");
      skillSection.append(node("h4", "bestiary-roll-subheading", "Trained skills"));
      const skillButtons = node("div", "bestiary-roll-buttons");
      for (const skill of skills) {
        const button = node("button", "button button--secondary", `${skill.name} ${signed(skill.bonus)}`); button.type = "button";
        button.addEventListener("click", () => rollD20(`${skill.name} check`, skill.bonus, mode.value, data));
        skillButtons.append(button);
      }
      skillSection.append(skillButtons); wrapper.append(skillSection);
    }

    const rollableFeatures = FEATURE_GROUPS.flatMap(([key, group]) => (data[key] || [])
      .filter((feature) => feature.attackBonus !== null || parseDiceExpression(feature.damage))
      .map((feature) => ({ feature, group })));
    if (rollableFeatures.length) {
      const combat = node("div", "bestiary-roll-group");
      combat.append(node("h4", "bestiary-roll-subheading", "Combat rolls"));
      const combatGrid = node("div", "bestiary-combat-rolls");
      for (const { feature, group } of rollableFeatures) {
        const card = node("article", "bestiary-combat-roll-card");
        const title = node("div"); title.append(node("strong", "", feature.name), node("small", "", group));
        const buttons = node("div");
        if (feature.attackBonus !== null) {
          const attack = node("button", "button button--primary", `Attack ${signed(feature.attackBonus)}`); attack.type = "button";
          attack.disabled = !featureHasEnoughCharges(feature);
          if (attack.disabled) attack.title = "Not enough charges";
          attack.addEventListener("click", () => rollD20(`${feature.name} attack`, feature.attackBonus, mode.value, data)); buttons.append(attack);
        }
        if (parseDiceExpression(feature.damage)) {
          const damage = node("button", "button button--secondary", `Damage ${feature.damage}`); damage.type = "button";
          damage.disabled = !featureHasEnoughCharges(feature);
          damage.addEventListener("click", () => rollDamage(feature, data));
          const critical = node("button", "button button--secondary", "Critical damage"); critical.type = "button";
          critical.disabled = !featureHasEnoughCharges(feature);
          critical.addEventListener("click", () => rollDamage(feature, data, { critical: true }));
          buttons.append(damage, critical);
        }
        card.append(title, buttons);
        const charges = renderFeatureChargeControls(feature, data, { compact: true });
        if (charges) card.append(charges);
        combatGrid.append(card);
      }
      combat.append(combatGrid); wrapper.append(combat);
    }

    const custom = node("div", "bestiary-custom-dice");
    const label = document.createElement("input"); label.placeholder = "Roll label"; label.value = "Custom roll";
    const expression = document.createElement("input"); expression.placeholder = "2d6 + 1d8 + 3"; expression.value = "1d20";
    const roll = node("button", "button button--primary", "Roll dice"); roll.type = "button";
    const submit = () => rollFormula(label.value.trim() || "Custom roll", expression.value, data);
    roll.addEventListener("click", submit);
    expression.addEventListener("keydown", (event) => { if (event.key === "Enter") submit(); });
    custom.append(label, expression, roll);
    wrapper.append(node("h4", "bestiary-roll-subheading", "Custom dice combination"), custom);
    return wrapper;
  }

  function renderConditions(data) {
    const { wrapper } = section("Conditions", "Live combat state");
    const controls = node("div", "bestiary-condition-controls");
    const select = optionSelect(CONDITIONS.filter((condition) => !data.conditions.includes(condition)), "", () => {}, { placeholder: "Choose a condition" });
    const custom = document.createElement("input"); custom.placeholder = "Custom condition";
    const add = node("button", "button button--secondary", "Add"); add.type = "button";
    add.addEventListener("click", () => {
      const value = custom.value.trim() || select.value;
      if (!value || data.conditions.some((condition) => condition.toLowerCase() === value.toLowerCase())) return;
      data.conditions.push(value);
      markDirty();
      renderDetail();
    });
    controls.append(select, custom, add);
    const chips = node("div", "bestiary-condition-chips");
    for (const condition of data.conditions) {
      const chip = node("button", "condition-chip", `${condition} ×`); chip.type = "button";
      chip.addEventListener("click", () => {
        data.conditions = data.conditions.filter((item) => item !== condition);
        markDirty();
        renderDetail();
      });
      chips.append(chip);
    }
    if (!data.conditions.length) chips.append(node("small", "", "No active conditions."));
    wrapper.append(controls, chips);
    return wrapper;
  }

  function renderFeatureEditor(data, key, title) {
    const { wrapper, header } = section(title);
    const add = node("button", "button button--secondary", `Add ${title.replace(/s$/, "")}`); add.type = "button";
    add.addEventListener("click", () => {
      data[key].push(normalizeFeature({ name: `New ${title.replace(/s$/, "").toLowerCase()}` }));
      markDirty();
      renderDetail();
    });
    header.append(add);
    const list = node("div", "bestiary-feature-editors");
    for (const feature of data[key]) {
      const card = node("article", "bestiary-feature-editor");
      const top = node("div", "bestiary-feature-editor-top");
      const name = document.createElement("input"); name.value = feature.name; name.placeholder = "Name";
      name.addEventListener("input", () => { feature.name = name.value; markDirty(); });
      const remove = node("button", "text-button", "Remove"); remove.type = "button";
      remove.addEventListener("click", () => {
        data[key] = data[key].filter((item) => item.id !== feature.id);
        markDirty();
        renderDetail();
      });
      top.append(name, remove);
      const rollFields = node("div", "bestiary-feature-roll-fields");
      const attackField = editorField(feature.attackAuto ? "Attack bonus · auto" : "Attack bonus · custom", feature.attackBonus ?? "", (value, control) => {
        feature.attackBonus = control.value === "" ? null : wholeNumber(value); feature.attackAuto = false; markDirty();
      }, { type: "number", placeholder: "Derived from description" });
      const damageField = editorField(feature.damageAuto ? "Damage dice · auto" : "Damage dice · custom", feature.damage, (value) => {
        feature.damage = normalizeDiceFormula(value); feature.damageAuto = false; markDirty();
      }, { placeholder: "Derived from description" });
      rollFields.append(
        attackField,
        damageField,
        editorField("Roll", feature.rollMode, (value) => { feature.rollMode = value; markDirty(); }, {
          options: ["normal", "advantage", "disadvantage"], placeholder: null,
        }),
      );
      const description = document.createElement("textarea");
      description.rows = 4; description.wrap = "soft"; description.value = feature.description; description.placeholder = "Complete rules, reach or range, target, save, outcome, recharge…";
      description.addEventListener("input", () => { feature.description = description.value; markDirty(); });
      description.addEventListener("change", () => {
        const inferred = inferFeatureRolls(feature.description);
        if (feature.attackAuto) feature.attackBonus = inferred.attackBonus;
        if (feature.damageAuto) feature.damage = inferred.damage;
        markDirty();
        renderDetail();
      });
      const tools = node("div", "bestiary-feature-editor-tools");
      const autofill = node("button", "text-button", "Autofill rolls from description"); autofill.type = "button";
      autofill.addEventListener("click", () => {
        const inferred = inferFeatureRolls(feature.description);
        feature.attackBonus = inferred.attackBonus;
        feature.damage = inferred.damage;
        feature.attackAuto = true;
        feature.damageAuto = true;
        markDirty();
        renderDetail();
        notify(inferred.attackBonus !== null || inferred.damage
          ? `${feature.name} roll fields refreshed from its description.`
          : `No attack bonus or damage dice were found in ${feature.name}’s description.`);
      });
      tools.append(autofill, node("small", "", "Autofilled values remain editable; typing a replacement changes that field to Custom."));

      const chargeBuilder = document.createElement("details");
      chargeBuilder.className = "bestiary-feature-charge-builder";
      chargeBuilder.open = feature.chargesEnabled;
      const chargeSummary = node("summary", "", feature.chargesEnabled ? `Charges · ${feature.chargesCurrent}/${feature.chargesMax}` : "Add optional charges");
      const chargeToggle = node("label", "bestiary-charge-toggle");
      const chargeEnabled = document.createElement("input"); chargeEnabled.type = "checkbox"; chargeEnabled.checked = feature.chargesEnabled;
      chargeEnabled.addEventListener("change", () => {
        feature.chargesEnabled = chargeEnabled.checked;
        if (feature.chargesEnabled && feature.chargesCurrent <= 0) feature.chargesCurrent = feature.chargesMax;
        markDirty(); renderDetail();
      });
      chargeToggle.append(chargeEnabled, node("span", "", "Track charges for this attack or action"));
      const chargeFields = node("div", "bestiary-feature-charge-fields");
      chargeFields.hidden = !feature.chargesEnabled;
      chargeFields.append(
        editorField("Maximum", feature.chargesMax, (value) => {
          feature.chargesMax = Math.max(1, wholeNumber(value, 1)); feature.chargesCurrent = Math.min(feature.chargesCurrent, feature.chargesMax); markDirty();
        }, { type: "number", min: 1 }),
        editorField("Current", feature.chargesCurrent, (value) => { feature.chargesCurrent = Math.max(0, Math.min(feature.chargesMax, wholeNumber(value))); markDirty(); }, { type: "number", min: 0 }),
        editorField("Cost per use", feature.chargeCost, (value) => { feature.chargeCost = Math.max(1, wholeNumber(value, 1)); markDirty(); }, { type: "number", min: 1 }),
        editorField("Recharge", feature.chargeRecharge, (value) => { feature.chargeRecharge = value; markDirty(); }, { placeholder: "Manual, short rest, dawn…" }),
        editorField("Charge notes", feature.chargeNotes, (value) => { feature.chargeNotes = value; markDirty(); }, {
          textarea: true, rows: 2, placeholder: "What spends or restores charges, special limits, backlash…", className: "bestiary-field bestiary-field--wide",
        }),
      );
      chargeBuilder.append(chargeSummary, chargeToggle, chargeFields);
      const actions = node("div", "bestiary-feature-roll-actions");
      if (feature.attackBonus !== null) {
        const attack = node("button", "button button--secondary", "Attack"); attack.type = "button";
        attack.addEventListener("click", () => rollD20(`${feature.name} attack`, feature.attackBonus, feature.rollMode, data));
        actions.append(attack);
      }
      if (feature.damage) {
        const damage = node("button", "button button--secondary", "Damage"); damage.type = "button";
        damage.addEventListener("click", () => rollDamage(feature, data));
        const critical = node("button", "button button--secondary", "Critical"); critical.type = "button";
        critical.addEventListener("click", () => rollDamage(feature, data, { critical: true }));
        actions.append(damage, critical);
      }
      card.append(top, rollFields, description, tools, chargeBuilder, actions);
      list.append(card);
    }
    if (!data[key].length) list.append(node("p", "bestiary-empty", `No ${title.toLowerCase()} added.`));
    wrapper.append(list);
    return wrapper;
  }

  function renderRosterToggle(data, record = null) {
    const label = node("label", "bestiary-active-toggle");
    const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = data.activeRoster;
    const linked = record && isCreatureLinked(record.id);
    checkbox.disabled = linked || data.mode !== "quick";
    const copy = node("span", "", linked ? "Full sheet uses campaign roster" : data.mode !== "quick" ? "Only quick builds use active roster" : "Show in active roster");
    checkbox.addEventListener("change", () => {
      data.activeRoster = checkbox.checked;
      markDirty();
      renderList();
      renderActiveRoster();
      renderDetail();
    });
    label.append(checkbox, copy);
    return label;
  }

  function renderPlayHpTools(data) {
    const tools = node("div", "bestiary-play-hp-tools");
    const status = node("div", "bestiary-play-hp-status");
    status.append(node("strong", "", `${data.currentHp} / ${data.maximumHp}`), node("small", "", `HP${data.temporaryHp ? ` · ${data.temporaryHp} temporary` : ""}`));
    const amount = document.createElement("input"); amount.type = "number"; amount.min = "0"; amount.value = "1"; amount.inputMode = "numeric"; amount.setAttribute("aria-label", "HP adjustment amount");
    const damage = node("button", "button button--danger", "Damage"); damage.type = "button";
    damage.addEventListener("click", () => {
      let remaining = Math.max(0, wholeNumber(amount.value));
      const absorbed = Math.min(data.temporaryHp, remaining); data.temporaryHp -= absorbed; remaining -= absorbed;
      data.currentHp = Math.max(0, data.currentHp - remaining); markDirty(); renderDetail(); renderActiveRoster();
    });
    const heal = node("button", "button button--heal", "Heal"); heal.type = "button";
    heal.addEventListener("click", () => { data.currentHp = Math.min(data.maximumHp, data.currentHp + Math.max(0, wholeNumber(amount.value))); markDirty(); renderDetail(); renderActiveRoster(); });
    const temporary = node("button", "button button--secondary", "Add temp HP"); temporary.type = "button";
    temporary.addEventListener("click", () => { data.temporaryHp += Math.max(0, wholeNumber(amount.value)); markDirty(); renderDetail(); renderActiveRoster(); });
    const reset = node("button", "button button--secondary", "Reset"); reset.type = "button";
    reset.addEventListener("click", () => { data.currentHp = data.maximumHp; data.temporaryHp = 0; markDirty(); renderDetail(); renderActiveRoster(); });
    tools.append(status, amount, damage, heal, temporary, reset);
    return tools;
  }

  function renderCreaturePlayView(record) {
    const data = record.data;
    elements.detail.replaceChildren();
    const header = node("header", "bestiary-creature-header");
    const heading = node("div");
    heading.append(node("p", "eyebrow", `Play mode · ${data.kind === "npc" ? "NPC" : "Monster"}`), node("h2", "", data.name), node("small", "", data.source || "Tandora custom"));
    const headerActions = node("div", "bestiary-creature-actions");
    const edit = node("button", "button button--primary", "Edit sheet"); edit.type = "button";
    edit.addEventListener("click", () => { editing = true; renderDetail(); });
    headerActions.append(renderRosterToggle(data, record));
    if (data.kind === "npc" && onConvertToCharacterSheet) {
      const convert = node("button", "button button--secondary", isCreatureLinked(record.id) ? "Open full character sheet" : "Create full character sheet"); convert.type = "button";
      convert.addEventListener("click", () => void onConvertToCharacterSheet(record));
      headerActions.append(convert);
    }
    headerActions.append(edit);
    header.append(heading, headerActions);
    elements.detail.append(header);

    const play = node("div", "bestiary-play-sheet");
    const combat = section("Combat state", "Fast live controls for roleplay and encounters");
    const summary = node("div", "bestiary-play-summary");
    for (const [label, value] of [
      ["Armor Class", data.armorClass], ["Speed", data.speed || "—"], ["Initiative", signed(data.initiative)],
      ["Passive Perception", data.passivePerception], ["Challenge", data.challengeRating || "—"], ["Proficiency", signed(data.proficiencyBonus)],
    ]) {
      const item = node("div"); item.append(node("span", "", label), node("strong", "", String(value))); summary.append(item);
    }
    combat.wrapper.append(summary, renderPlayHpTools(data));
    play.append(combat.wrapper, renderConditions(data), renderDiceDesk(data, { editable: true }));

    const block = node("article", "bestiary-statblock bestiary-statblock--play");
    const identity = node("div", "bestiary-statblock-summary");
    for (const line of [
      readOnlyLine("Creature", `${data.size || "—"} ${data.type || "creature"}${data.alignment ? ` · ${data.alignment}` : ""}`),
      readOnlyLine("Saving Throws", data.saves), readOnlyLine("Skills", data.skills),
      readOnlyLine("Damage Vulnerabilities", data.vulnerabilities), readOnlyLine("Damage Resistances", data.resistances),
      readOnlyLine("Damage Immunities", data.immunities), readOnlyLine("Condition Immunities", data.conditionImmunities),
      readOnlyLine("Senses", data.senses), readOnlyLine("Languages", data.languages || "—"),
    ]) if (line) identity.append(line);
    const abilities = node("div", "bestiary-statblock-abilities");
    for (const [key, label] of ABILITIES) {
      const ability = node("div"); ability.append(node("strong", "", label), node("span", "", `${data.abilities[key]} (${signed(abilityModifier(data.abilities[key]))})`)); abilities.append(ability);
    }
    block.append(identity, abilities);
    for (const [key, title] of FEATURE_GROUPS) {
      const rendered = renderReadOnlyFeatures(data, key, title); if (rendered) block.append(rendered);
    }
    if (data.spells) {
      const magic = node("section", "bestiary-statblock-section"); magic.append(node("h3", "", "Spells"), node("p", "", data.spells));
      if (data.spellSlots.length) magic.append(node("small", "", `Slots by level: ${data.spellSlots.join(", ")}`));
      block.append(magic);
    }
    if (data.inventory) {
      const inventory = node("section", "bestiary-statblock-section"); inventory.append(node("h3", "", "Inventory & equipment"), node("p", "", data.inventory)); block.append(inventory);
    }
    if (data.description) {
      const description = node("section", "bestiary-statblock-section"); description.append(node("h3", "", "Description"), node("p", "", data.description)); block.append(description);
    }
    if (data.notes) {
      const notes = document.createElement("details"); notes.className = "bestiary-play-notes";
      notes.append(node("summary", "", "Private DM notes"), node("p", "", data.notes)); block.append(notes);
    }
    play.append(block);
    elements.detail.append(play);
  }

  function renderCreatureEditor(record) {
    const data = record.data;
    elements.detail.replaceChildren();
    const header = node("header", "bestiary-creature-header");
    const heading = node("div");
    heading.append(node("p", "eyebrow", `${data.mode === "quick" ? "Quick build" : "Full sheet"} · ${data.kind === "npc" ? "NPC" : "Monster"}`));
    const title = node("h2", "", data.name);
    heading.append(title, node("small", "", data.source || "Tandora custom"));
    const headerActions = node("div", "bestiary-creature-actions");
    const done = node("button", "button button--primary", "Done editing"); done.type = "button";
    done.addEventListener("click", async () => { if (dirty) await saveActive(); editing = false; renderDetail(); });
    headerActions.append(renderRosterToggle(data, record), done);
    if (data.kind === "npc" && onConvertToCharacterSheet) {
      const convert = node("button", "button button--secondary", isCreatureLinked(record.id) ? "Open full character sheet" : "Create full character sheet"); convert.type = "button";
      convert.addEventListener("click", async () => {
        if (dirty && !(await saveActive())) return;
        await onConvertToCharacterSheet(record);
      });
      headerActions.append(convert);
    }
    if (data.mode === "quick") {
      const expand = node("button", "button button--secondary", "Expand to full sheet"); expand.type = "button";
      expand.addEventListener("click", () => { data.mode = "full"; record.build_mode = "full"; markDirty(); renderDetail(); });
      headerActions.append(expand);
    }
    const duplicate = node("button", "button button--secondary", "Duplicate"); duplicate.type = "button";
    duplicate.addEventListener("click", () => void duplicateCreature(record));
    const remove = node("button", "button button--danger", "Delete"); remove.type = "button";
    remove.addEventListener("click", () => void deleteCreature(record));
    headerActions.append(duplicate, remove);
    header.append(heading, headerActions);
    elements.detail.append(header);

    const form = node("div", "bestiary-sheet-editor");
    form.append(renderDiceDesk(data, { editable: true }));
    const identity = section("Identity", data.mode === "quick" ? "Only the table-ready essentials are required" : "Complete stat-block identity");
    const identityGrid = node("div", "bestiary-editor-grid bestiary-editor-grid--identity");
    identityGrid.append(
      editorField("Name", data.name, (value) => { data.name = String(value).slice(0, 180); record.name = data.name; title.textContent = data.name; markDirty(); }, { className: "bestiary-field bestiary-field--wide" }),
      editorField("Kind", data.kind, (value) => { data.kind = value; record.creature_kind = value; markDirty(); renderDetail(); }, { options: ["npc", "monster"], placeholder: null }),
      editorField("Size", data.size, (value) => { data.size = value; markDirty(); }, { options: SIZES }),
      editorField("Creature type", data.type, (value) => { data.type = value; markDirty(); }, { placeholder: "Humanoid, dragon…" }),
      editorField("Alignment", data.alignment, (value) => { data.alignment = value; markDirty(); }, { placeholder: "Any alignment" }),
      editorField("Challenge rating", data.challengeRating, (value) => { data.challengeRating = value; markDirty(); }, { placeholder: "1/2, 5, 12…" }),
      editorField("Source", data.source, (value) => { data.source = value; markDirty(); }, { className: "bestiary-field bestiary-field--wide" }),
    );
    identity.wrapper.append(identityGrid);
    form.append(identity.wrapper);

    const combat = section("Combat basics", "Live HP remains between sessions");
    const combatGrid = node("div", "bestiary-editor-grid bestiary-editor-grid--combat");
    combatGrid.append(
      editorField("Armor class", data.armorClass, (value) => { data.armorClass = Math.max(0, wholeNumber(value)); markDirty(); }, { type: "number" }),
      editorField("Armor detail", data.armorDetail, (value) => { data.armorDetail = value; markDirty(); }, { placeholder: "Natural armor" }),
      editorField("Maximum HP", data.maximumHp, (value) => { data.maximumHp = Math.max(1, wholeNumber(value, 1)); data.currentHp = Math.min(data.currentHp, data.maximumHp); markDirty(); }, { type: "number", min: 1 }),
      editorField("Current HP", data.currentHp, (value) => { data.currentHp = Math.max(0, Math.min(data.maximumHp, wholeNumber(value))); markDirty(); }, { type: "number", min: 0 }),
      editorField("Temporary HP", data.temporaryHp, (value) => { data.temporaryHp = Math.max(0, wholeNumber(value)); markDirty(); }, { type: "number", min: 0 }),
      editorField("Hit dice / formula", data.hitDice, (value) => { data.hitDice = value; markDirty(); }, { placeholder: "4d8 + 8" }),
      editorField("Speed", data.speed, (value) => { data.speed = value; markDirty(); }, { placeholder: "30 ft., fly 60 ft." }),
      editorField("Initiative", data.initiative, (value) => { data.initiative = wholeNumber(value); markDirty(); }, { type: "number" }),
      editorField("Passive Perception", data.passivePerception, (value) => { data.passivePerception = wholeNumber(value); markDirty(); }, { type: "number" }),
      editorField("Proficiency bonus", data.proficiencyBonus, (value) => { data.proficiencyBonus = wholeNumber(value); markDirty(); }, { type: "number" }),
    );
    const hpTools = node("div", "bestiary-hp-tools");
    const amount = document.createElement("input"); amount.type = "number"; amount.min = "0"; amount.value = "1"; amount.inputMode = "numeric"; amount.setAttribute("aria-label", "HP adjustment amount");
    const damage = node("button", "button button--danger", "Damage"); damage.type = "button";
    const heal = node("button", "button button--heal", "Heal"); heal.type = "button";
    const reset = node("button", "button button--secondary", "Reset HP"); reset.type = "button";
    damage.addEventListener("click", () => {
      let remaining = Math.max(0, wholeNumber(amount.value));
      const absorbed = Math.min(data.temporaryHp, remaining); data.temporaryHp -= absorbed; remaining -= absorbed;
      data.currentHp = Math.max(0, data.currentHp - remaining); markDirty(); renderDetail();
    });
    heal.addEventListener("click", () => { data.currentHp = Math.min(data.maximumHp, data.currentHp + Math.max(0, wholeNumber(amount.value))); markDirty(); renderDetail(); });
    reset.addEventListener("click", () => { data.currentHp = data.maximumHp; data.temporaryHp = 0; markDirty(); renderDetail(); });
    hpTools.append(node("span", "", `${data.currentHp} / ${data.maximumHp} HP${data.temporaryHp ? ` + ${data.temporaryHp} temp` : ""}`), amount, damage, heal, reset);
    combat.wrapper.append(combatGrid, hpTools);
    form.append(combat.wrapper);

    const abilities = section("Ability scores", "Click a score to make a private DM check unless roll sharing is enabled");
    const abilityGrid = node("div", "bestiary-abilities");
    for (const [key, label] of ABILITIES) {
      const card = node("div", "bestiary-ability");
      card.append(node("span", "", label));
      const modifier = node("strong", "", signed(abilityModifier(data.abilities[key])));
      const input = document.createElement("input"); input.type = "number"; input.min = "1"; input.max = "40"; input.value = data.abilities[key]; input.inputMode = "numeric";
      input.addEventListener("input", () => { data.abilities[key] = Math.max(1, wholeNumber(input.value, 10)); modifier.textContent = signed(abilityModifier(data.abilities[key])); markDirty(); });
      const check = node("button", "", "Check"); check.type = "button";
      check.addEventListener("click", () => rollD20(`${label} check`, abilityModifier(data.abilities[key]), "normal", data));
      card.append(modifier, input, check);
      abilityGrid.append(card);
    }
    abilities.wrapper.append(abilityGrid);
    form.append(abilities.wrapper, renderConditions(data), renderFeatureEditor(data, "actions", "Actions"));

    if (data.mode === "full") {
      if (data.kind === "npc") {
        const character = section("NPC character details", "Optional player-character-style identity and advancement");
        const characterGrid = node("div", "bestiary-editor-grid bestiary-editor-grid--identity");
        for (const [label, key, placeholder, options] of [
          ["Race / ancestry", "race", "Human, elf, dragonborn…", {}], ["Subrace", "subrace", "High elf, hill dwarf…", {}],
          ["Class", "className", "Fighter, wizard…", {}], ["Subclass", "subclass", "Battle Master, Evocation…", {}],
          ["Level", "level", "1", { type: "number", min: 1, max: 20 }], ["Background", "background", "Soldier, sage…", {}],
        ]) characterGrid.append(editorField(label, data[key], (value) => {
          data[key] = key === "level" ? Math.max(1, Math.min(20, wholeNumber(value, 1))) : value; markDirty();
        }, { placeholder, ...options }));
        characterGrid.append(editorField("Inventory & equipment", data.inventory, (value) => { data.inventory = value; markDirty(); }, {
          textarea: true, rows: 4, placeholder: "Weapons, armor, carried gear, valuables…", className: "bestiary-field bestiary-field--wide",
        }));
        character.wrapper.append(characterGrid);
        form.append(character.wrapper);
      }
      const details = section("Defenses, senses & training");
      const detailsGrid = node("div", "bestiary-editor-grid bestiary-editor-grid--details");
      for (const [label, key, placeholder] of [
        ["Saving throws", "saves", "Dex +5, Wis +3"], ["Skills", "skills", "Perception +6, Stealth +5"],
        ["Damage vulnerabilities", "vulnerabilities", "Radiant"], ["Damage resistances", "resistances", "Cold; bludgeoning from nonmagical attacks"],
        ["Damage immunities", "immunities", "Poison"], ["Condition immunities", "conditionImmunities", "Charmed, poisoned"],
        ["Senses", "senses", "Darkvision 60 ft."], ["Languages", "languages", "Common, Draconic"],
      ]) detailsGrid.append(editorField(label, data[key], (value) => { data[key] = value; markDirty(); }, { textarea: true, rows: 2, placeholder }));
      details.wrapper.append(detailsGrid);
      form.append(details.wrapper);
      for (const [key, label] of FEATURE_GROUPS) if (key !== "actions") form.append(renderFeatureEditor(data, key, label));

      const magic = section("Spellcasting", "Use complete names or paste a prepared spell list");
      const magicGrid = node("div", "bestiary-editor-grid bestiary-editor-grid--details");
      const spellField = editorField("Spells", data.spells, (value) => { data.spells = value; markDirty(); }, { textarea: true, rows: 5, placeholder: "Cantrips and leveled spells…" });
      const spellControl = spellField.querySelector("textarea");
      magicGrid.append(
        spellField,
        editorField("Slots by level", data.spellSlots.join(", "), (value) => {
          data.spellSlots = String(value).split(",").map((item) => Math.max(0, wholeNumber(item.trim()))); markDirty();
        }, { textarea: true, rows: 2, placeholder: "4, 3, 2, 0, 0…" }),
      );
      magic.wrapper.append(magicGrid, renderSpellCatalogBrowser(data, spellControl));
      form.append(magic.wrapper);
    }

    const story = section(data.mode === "quick" ? "Quick notes" : "Description & private notes");
    const storyGrid = node("div", "bestiary-editor-grid bestiary-editor-grid--details");
    if (data.mode === "full") storyGrid.append(editorField("Description", data.description, (value) => { data.description = value; markDirty(); }, { textarea: true, rows: 5, placeholder: "Appearance, behavior, background…" }));
    storyGrid.append(editorField("DM notes", data.notes, (value) => { data.notes = value; markDirty(); }, { textarea: true, rows: 5, placeholder: "Voice, motive, tactics, secrets, encounter notes…" }));
    const sharing = node("label", "bestiary-sharing-toggle");
    const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.checked = data.shareRolls;
    checkbox.addEventListener("change", () => { data.shareRolls = checkbox.checked; markDirty(); });
    sharing.append(checkbox, node("span", "", "Share this creature’s digital dice results with signed-in players"));
    story.wrapper.append(storyGrid, sharing);
    form.append(story.wrapper);
    elements.detail.append(form);
  }

  function readOnlyLine(label, value) {
    if (value === "" || value === null || value === undefined) return null;
    const line = node("div", "bestiary-stat-line"); line.append(node("strong", "", label), node("span", "", String(value))); return line;
  }

  function renderReadOnlyFeatures(data, key, title) {
    if (!data[key]?.length) return null;
    const wrapper = node("section", "bestiary-statblock-section"); wrapper.append(node("h3", "", title));
    for (const feature of data[key]) {
      const card = node("article", "bestiary-statblock-feature");
      card.append(node("h4", "", feature.name));
      if (feature.description) card.append(node("p", "", feature.description));
      const actions = node("div", "bestiary-feature-roll-actions");
      if (feature.attackBonus !== null) {
        const attack = node("button", "button button--secondary", `Attack ${signed(feature.attackBonus)}`); attack.type = "button";
        attack.disabled = !featureHasEnoughCharges(feature);
        attack.addEventListener("click", () => rollD20(`${feature.name} attack`, feature.attackBonus, feature.rollMode, data)); actions.append(attack);
      }
      if (feature.damage) {
        const damage = node("button", "button button--secondary", `Damage ${feature.damage}`); damage.type = "button";
        damage.disabled = !featureHasEnoughCharges(feature);
        damage.addEventListener("click", () => rollDamage(feature, data));
        const critical = node("button", "button button--secondary", "Critical damage"); critical.type = "button";
        critical.disabled = !featureHasEnoughCharges(feature);
        critical.addEventListener("click", () => rollDamage(feature, data, { critical: true }));
        actions.append(damage, critical);
      }
      if (actions.childElementCount) card.append(actions);
      const charges = renderFeatureChargeControls(feature, data);
      if (charges) card.append(charges);
      wrapper.append(card);
    }
    return wrapper;
  }

  function renderTemplateDetail(template) {
    const data = normalizeCreature(template.data, "monster", "full");
    elements.detail.replaceChildren();
    const header = node("header", "bestiary-creature-header");
    const heading = node("div");
    heading.append(node("p", "eyebrow", "Monster Manual template"), node("h2", "", data.name), node("small", "", `${data.size} ${data.type}${data.alignment ? ` · ${data.alignment}` : ""}`));
    const actions = node("div", "bestiary-creature-actions");
    for (const [kind, label] of [["monster", "Create monster"], ["npc", "Create as NPC"]]) {
      const button = node("button", kind === "monster" ? "button button--primary" : "button button--secondary", label); button.type = "button";
      button.addEventListener("click", () => void createCreature(kind, "full", template)); actions.append(button);
    }
    header.append(heading, actions);
    const block = node("article", "bestiary-statblock");
    const summary = node("div", "bestiary-statblock-summary");
    summary.append(
      readOnlyLine("Armor Class", `${data.armorClass}${data.armorDetail ? ` (${data.armorDetail})` : ""}`),
      readOnlyLine("Hit Points", `${data.maximumHp}${data.hitDice ? ` (${data.hitDice})` : ""}`),
      readOnlyLine("Speed", data.speed),
    );
    const abilityGrid = node("div", "bestiary-statblock-abilities");
    for (const [key, label] of ABILITIES) {
      const ability = node("div"); ability.append(node("strong", "", label), node("span", "", `${data.abilities[key]} (${signed(abilityModifier(data.abilities[key]))})`)); abilityGrid.append(ability);
    }
    const metadata = node("div", "bestiary-statblock-lines");
    for (const line of [
      readOnlyLine("Saving Throws", data.saves), readOnlyLine("Skills", data.skills), readOnlyLine("Damage Vulnerabilities", data.vulnerabilities),
      readOnlyLine("Damage Resistances", data.resistances), readOnlyLine("Damage Immunities", data.immunities), readOnlyLine("Condition Immunities", data.conditionImmunities),
      readOnlyLine("Senses", `${data.senses}${data.passivePerception ? `${data.senses ? ", " : ""}passive Perception ${data.passivePerception}` : ""}`),
      readOnlyLine("Languages", data.languages || "—"), readOnlyLine("Challenge", `${data.challengeRating || "—"} (PB ${signed(data.proficiencyBonus)})`),
    ]) if (line) metadata.append(line);
    block.append(summary, abilityGrid, metadata);
    for (const [key, title] of FEATURE_GROUPS) {
      const rendered = renderReadOnlyFeatures(data, key, title); if (rendered) block.append(rendered);
    }
    if (data.spells) {
      const magic = node("section", "bestiary-statblock-section"); magic.append(node("h3", "", "Spells"), node("p", "", data.spells));
      if (data.spellSlots.length) magic.append(node("small", "", `Slots by level: ${data.spellSlots.join(", ")}`));
      block.append(magic);
    }
    if (data.description) {
      const description = node("section", "bestiary-statblock-section"); description.append(node("h3", "", "Description"), node("p", "", data.description)); block.append(description);
    }
    elements.detail.append(header, renderDiceDesk(data), block);
  }

  function renderDetail() {
    const creature = selectedCreature();
    if (creature) { editing ? renderCreatureEditor(creature) : renderCreaturePlayView(creature); return; }
    const template = selectedTemplate();
    if (template) { renderTemplateDetail(template); return; }
    showPlaceholder();
  }

  async function openCreatureFromRoster(record) {
    if (!record) return;
    if (dirty && !(await saveActive())) return;
    await open();
    activeTab = "creatures";
    selectedType = "creature";
    selectedId = record.id;
    editing = false;
    updateTabs();
    renderList();
    renderDetail();
  }

  function renderActiveController(record) {
    if (!elements.activeController) return;
    elements.activeController.replaceChildren();
    elements.activeController.hidden = !record;
    if (!record) return;
    const data = record.data;
    const header = node("header", "dm-creature-controller-heading");
    const copy = node("div");
    copy.append(node("p", "eyebrow", `Controlling · ${data.kind === "npc" ? "NPC" : "Monster"}`), node("h3", "", data.name), node("small", "", "Use these controls at the table without opening another window."));
    const actions = node("div", "dm-creature-controller-actions");
    const full = node("button", "button button--secondary", "Open full sheet"); full.type = "button";
    full.addEventListener("click", () => void openCreatureFromRoster(record));
    const close = node("button", "text-button", "Stop controlling"); close.type = "button";
    close.addEventListener("click", () => { selectedActiveId = ""; renderActiveRoster(); });
    actions.append(full, close); header.append(copy, actions);

    const live = node("div", "dm-creature-controller-live");
    live.append(renderPlayHpTools(data));
    const conditions = renderConditions(data); conditions.classList.add("dm-creature-controller-conditions");
    live.append(conditions);

    const dice = document.createElement("details");
    dice.className = "dm-creature-controller-dice";
    dice.open = true;
    dice.append(node("summary", "", "Attacks, checks & dice"), renderDiceDesk(data, { editable: true }));
    elements.activeController.append(header, live, dice);
  }

  function renderActiveRoster() {
    if (!elements.activeRoster) return;
    elements.activeRoster.hidden = !enabled;
    if (!enabled) return;
    const active = creatures.filter((record) => record.data.activeRoster && record.data.mode === "quick" && !isCreatureLinked(record.id));
    if (selectedActiveId && !active.some((record) => record.id === selectedActiveId)) selectedActiveId = "";
    elements.activeRosterCount.textContent = `${active.length} active`;
    elements.activeRosterEmpty.hidden = active.length > 0;
    elements.activeRosterList.replaceChildren();
    for (const record of active) {
      const data = record.data;
      const card = node("button", `dm-creature-card${record.id === selectedActiveId ? " is-selected" : ""}`); card.type = "button";
      const identity = node("div", "dm-creature-card-identity");
      identity.append(node("strong", "", data.name), node("small", "", `${data.kind === "npc" ? "NPC" : "Monster"}${data.challengeRating ? ` · CR ${data.challengeRating}` : ""}`));
      const live = node("div", "dm-creature-card-live");
      live.append(node("strong", "", `${data.currentHp}/${data.maximumHp} HP`), node("small", "", `AC ${data.armorClass}${data.conditions.length ? ` · ${data.conditions.join(", ")}` : ""}`));
      card.append(identity, live);
      card.setAttribute("aria-pressed", String(record.id === selectedActiveId));
      card.addEventListener("click", () => {
        selectedActiveId = selectedActiveId === record.id ? "" : record.id;
        renderActiveRoster();
      });
      elements.activeRosterList.append(card);
    }
    renderActiveController(active.find((record) => record.id === selectedActiveId) || null);
  }

  function filteredRecords() {
    const query = elements.search.value.trim().toLowerCase();
    const type = elements.typeFilter.value.toLowerCase();
    const cr = elements.crFilter.value;
    const kind = elements.kindFilter.value;
    const source = activeTab === "creatures" ? creatures : templates;
    return source.filter((record) => {
      const data = record.data;
      if (activeTab === "creatures" && kind && data.kind !== kind) return false;
      if (type && !String(data.type || record.creature_type || "").toLowerCase().startsWith(type)) return false;
      if (cr && String(data.challengeRating || record.challenge_rating || "") !== cr) return false;
      return !query || searchableCreature(data, record).includes(query);
    });
  }

  function renderList() {
    elements.results.replaceChildren();
    const records = filteredRecords();
    elements.resultsLabel.textContent = activeTab === "creatures" ? "Saved creatures" : "Monster Manual";
    elements.resultsCount.textContent = `${records.length}`;
    elements.kindFilter.disabled = activeTab === "templates";
    for (const record of records) {
      const data = record.data;
      const type = activeTab === "creatures" ? "creature" : "template";
      const button = node("button", `bestiary-result${selectedType === type && selectedId === record.id ? " is-selected" : ""}`); button.type = "button";
      const identity = node("div"); identity.append(node("strong", "", data.name || record.name));
      identity.append(node("small", "", `${data.size || ""} ${data.type || record.creature_type || "Creature"}`.trim()));
      const meta = node("span", "");
      meta.append(node("b", "", data.challengeRating ? `CR ${data.challengeRating}` : (data.mode === "quick" ? "Quick" : "Full")));
      if (activeTab === "creatures") meta.append(node("small", "", `${data.kind === "npc" ? "NPC" : "Monster"}${data.activeRoster ? " · Active" : ""}`));
      button.append(identity, meta);
      button.addEventListener("click", async () => {
        if (dirty) await saveActive();
        selectedType = type; selectedId = record.id; editing = false; renderList(); renderDetail();
      });
      elements.results.append(button);
    }
    if (!records.length) elements.results.append(node("p", "bestiary-empty", activeTab === "templates" ? "No Monster Manual entries match these filters." : "No saved creatures match these filters."));
  }

  function populateFilters() {
    const currentType = elements.typeFilter.value;
    const currentCr = elements.crFilter.value;
    const types = [...new Set(templates.map((record) => String(record.data.type || record.creature_type || "").split("(")[0].trim()).filter(Boolean))].sort();
    const ratings = [...new Set(templates.map((record) => String(record.data.challengeRating || record.challenge_rating || "")).filter(Boolean))].sort((a, b) => crNumber(a) - crNumber(b));
    elements.typeFilter.replaceChildren(new Option("All types", ""), ...types.map((value) => new Option(value, value.toLowerCase())));
    elements.crFilter.replaceChildren(new Option("All CRs", ""), ...ratings.map((value) => new Option(`CR ${value}`, value)));
    elements.typeFilter.value = currentType;
    elements.crFilter.value = currentCr;
  }

  async function loadDataOnce() {
    const client = getSupabase();
    const [templateResult, creatureResult] = await Promise.all([
      client.from("bestiary_templates").select("id, source_key, name, source, creature_type, challenge_rating, data").order("name"),
      client.from("dm_creatures").select("*").eq("archived", false).order("updated_at", { ascending: false }),
    ]);
    if (!enabled || !isDm()) return false;
    if (templateResult.error || creatureResult.error) {
      loaded = false;
      const error = templateResult.error || creatureResult.error;
      showPlaceholder("The private bestiary needs its Supabase upgrade.", "Run dm-bestiary.sql and then import-monster-manual.sql. No player or character data has been affected.");
      notify(error.message || "The DM bestiary could not be loaded.");
      return false;
    }
    templates = (templateResult.data || []).map((record) => ({ ...record, data: normalizeCreature(record.data, "monster", "full") }));
    creatures = (creatureResult.data || []).map((record) => {
      const normalized = normalizeCreature(record.data, record.creature_kind, record.build_mode);
      normalized.portalCreatureId = record.id;
      return { ...record, data: normalized };
    });
    loaded = true;
    populateFilters();
    renderList();
    renderActiveRoster();
    renderDetail();
    subscribeRealtime();
    return true;
  }

  async function loadData() {
    if (!enabled || !isDm()) return false;
    if (loadingPromise) return loadingPromise;
    loadingPromise = loadDataOnce();
    try {
      return await loadingPromise;
    } finally {
      loadingPromise = undefined;
    }
  }

  async function createCreature(kind, mode, template = null) {
    if (!enabled || !isDm()) return;
    if (dirty && !(await saveActive())) return;
    const data = template ? normalizeCreature(deepCopy(template.data), kind, mode) : blankCreature(kind, mode);
    data.kind = kind; data.mode = mode; data.currentHp = data.maximumHp; data.temporaryHp = 0; data.conditions = []; data.notes = ""; data.shareRolls = false; data.activeRoster = false;
    if (template) data.name = `${data.name}${kind === "npc" ? " NPC" : ""}`;
    const client = getSupabase();
    const { data: inserted, error } = await client.from("dm_creatures").insert({
      template_id: template?.id || null,
      name: data.name,
      creature_kind: kind,
      build_mode: mode,
      data,
      created_by: getCurrentUser()?.id || null,
      updated_by: getCurrentUser()?.id || null,
    }).select("*").single();
    if (error) { notify(error.message || "The creature could not be created."); return; }
    const record = { ...inserted, data: normalizeCreature(inserted.data, inserted.creature_kind, inserted.build_mode) };
    record.data.portalCreatureId = record.id;
    creatures.unshift(record);
    activeTab = "creatures"; selectedType = "creature"; selectedId = record.id;
    editing = true; updateTabs(); renderList(); renderActiveRoster(); renderDetail();
    notify(`${record.name} added to the private DM roster.`);
  }

  async function duplicateCreature(record) {
    if (dirty && !(await saveActive())) return;
    const clone = normalizeCreature(deepCopy(record.data), record.data.kind, record.data.mode);
    clone.name = `${clone.name} Copy`;
    const { data: inserted, error } = await getSupabase().from("dm_creatures").insert({
      template_id: record.template_id || null,
      name: clone.name,
      creature_kind: clone.kind,
      build_mode: clone.mode,
      data: clone,
      created_by: getCurrentUser()?.id || null,
      updated_by: getCurrentUser()?.id || null,
    }).select("*").single();
    if (error) { notify(error.message || "The creature could not be duplicated."); return; }
    const created = { ...inserted, data: normalizeCreature(inserted.data, inserted.creature_kind, inserted.build_mode) };
    created.data.portalCreatureId = created.id;
    creatures.unshift(created); selectedType = "creature"; selectedId = created.id; editing = true; renderList(); renderActiveRoster(); renderDetail();
    notify(`${created.name} added to the private DM roster.`);
  }

  async function deleteCreature(record) {
    if (onDeleteCreature) {
      const deleted = await onDeleteCreature(record);
      if (!deleted) return;
    } else {
      if (!window.confirm(`Delete ${record.data.name}? This removes the saved DM creature and cannot be undone.`)) return;
      const { error } = await getSupabase().from("dm_creatures").delete().eq("id", record.id);
      if (error) { notify(error.message || "The creature could not be deleted."); return; }
    }
    clearTimeout(saveTimer); dirty = false;
    creatures = creatures.filter((item) => item.id !== record.id);
    selectedType = ""; selectedId = ""; editing = false; setSaveState("All creature changes saved"); renderList(); renderActiveRoster(); renderDetail();
    notify(`${record.data.name} deleted from the private DM roster.`);
  }

  function updateTabs() {
    elements.tabCreatures.setAttribute("aria-selected", String(activeTab === "creatures"));
    elements.tabTemplates.setAttribute("aria-selected", String(activeTab === "templates"));
  }

  function switchTab(tab) {
    activeTab = tab; selectedType = ""; selectedId = ""; editing = false; updateTabs(); renderList(); renderDetail();
  }

  function subscribeRealtime() {
    if (realtimeChannel || !loaded) return;
    realtimeChannel = getSupabase().channel(`dm-bestiary-${getCurrentUser()?.id || "dm"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "dm_creatures" }, () => {
        if (!dirty && !saving && Date.now() - lastLocalSaveAt > 2000) void loadData();
      }).subscribe();
  }

  function unsubscribeRealtime() {
    if (realtimeChannel && getSupabase()) getSupabase().removeChannel(realtimeChannel);
    realtimeChannel = undefined;
  }

  async function open() {
    if (!enabled || !isDm()) return;
    elements.backdrop.hidden = false;
    elements.panel.hidden = false;
    document.body.classList.add("portal-modal-open");
    if (!loaded) await loadData();
    elements.search.focus();
  }

  async function close() {
    if (dirty && !(await saveActive())) return;
    editing = false;
    elements.backdrop.hidden = true;
    elements.panel.hidden = true;
    document.body.classList.remove("portal-modal-open");
  }

  function setEnabled(value) {
    enabled = value === true && isDm();
    elements.toggle.hidden = !enabled;
    if (elements.activeRoster) elements.activeRoster.hidden = !enabled;
    if (!enabled) {
      elements.backdrop.hidden = true;
      elements.panel.hidden = true;
      document.body.classList.remove("portal-modal-open");
      clearTimeout(saveTimer);
      unsubscribeRealtime();
      loaded = false; templates = []; creatures = []; selectedType = ""; selectedId = ""; editing = false; dirty = false;
      renderActiveRoster();
    } else {
      renderActiveRoster();
      if (!loaded) void loadData();
    }
  }

  elements.toggle.addEventListener("click", () => void open());
  elements.close.addEventListener("click", () => void close());
  elements.backdrop.addEventListener("click", () => void close());
  elements.newQuick.addEventListener("click", () => void createCreature(elements.newKind.value, "quick"));
  elements.newFull.addEventListener("click", () => void createCreature(elements.newKind.value, "full"));
  elements.tabCreatures.addEventListener("click", () => switchTab("creatures"));
  elements.tabTemplates.addEventListener("click", () => switchTab("templates"));
  for (const control of [elements.search, elements.kindFilter, elements.typeFilter, elements.crFilter]) {
    control.addEventListener(control.tagName === "INPUT" ? "input" : "change", renderList);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.panel.hidden) void close();
  });

  return { setEnabled, loadData, saveActive, close };
}
