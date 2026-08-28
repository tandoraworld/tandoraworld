const copy = (value) => globalThis.structuredClone ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function textEntries(value) {
  return String(value || "").split(/[,;\n]+/).map((item) => item.trim()).filter(Boolean);
}

function spellEntries(value) {
  return textEntries(value).map((name) => ({ name: name.replace(/^.*?:\s*/, ""), level: 0 }));
}

export function characterSheetFromNpc(creature, baseSheet) {
  const source = creature?.data || creature || {};
  const sheet = copy(baseSheet);
  sheet.identity = {
    ...sheet.identity,
    name: String(source.name || "Converted NPC"),
    player: "DM-controlled NPC",
    race: String(source.race || ""),
    subrace: String(source.subrace || ""),
    className: String(source.className || ""),
    subclass: String(source.subclass || ""),
    level: Math.max(1, Math.min(20, Math.floor(Number(source.level) || 1))),
  };
  sheet.vitals = {
    ...sheet.vitals,
    armorClass: Number(source.armorClass) || 10,
    currentHp: Math.max(0, Number(source.currentHp) || 0),
    maxHp: Math.max(1, Number(source.maximumHp) || 1),
    tempHp: Math.max(0, Number(source.temporaryHp) || 0),
    speed: Number.parseInt(source.speed, 10) || 30,
    initiative: Number(source.initiative) || 0,
    passivePerception: Number(source.passivePerception) || 10,
    proficiencyBonus: Number(source.proficiencyBonus) || 2,
  };
  sheet.abilities = { ...sheet.abilities, ...(source.abilities || {}) };
  sheet.conditions = Array.isArray(source.conditions) ? [...source.conditions] : [];
  sheet.training = { ...sheet.training, background: String(source.background || "") };
  sheet.spells = spellEntries(source.spells);
  sheet.attacks = (source.actions || []).filter((action) => action.attackBonus !== null || action.damage).map((action) => ({
    id: id(),
    name: action.name || "NPC action",
    attackMode: "custom",
    attackBonus: Number(action.attackBonus) || 0,
    attackExtraBonus: 0,
    attackProficient: false,
    damage: String(action.damage || ""),
    damageType: "",
    range: "",
    notes: String(action.description || ""),
    usesCharges: action.chargesEnabled === true,
    currentCharges: Number(action.chargesCurrent) || 0,
    maxCharges: Number(action.chargesMax) || 0,
    rechargeNotes: [action.chargeRecharge, action.chargeNotes].filter(Boolean).join(" · "),
    chargeActions: [],
    hitEffects: [],
  }));
  const featureGroups = ["traits", "bonusActions", "reactions", "legendaryActions", "lairActions"];
  sheet.customFeatures = featureGroups.flatMap((group) => (source[group] || []).map((feature) => ({
    id: id(),
    name: feature.name || "NPC feature",
    source: `Converted ${source.kind === "monster" ? "monster" : "NPC"} · ${group}`,
    level: 0,
    uses: feature.chargesEnabled ? `${feature.chargesCurrent}/${feature.chargesMax}` : "",
    recharge: feature.chargeRecharge || "",
    description: feature.description || "",
  })));
  if (source.description) sheet.bioEntries = [{
    id: id(), text: String(source.description), authorId: "", authorName: "DM", authorRole: "dm", createdAt: new Date().toISOString(),
  }];
  sheet.notes = [source.notes, source.inventory ? `Original NPC inventory:\n${source.inventory}` : ""].filter(Boolean).join("\n\n");
  return sheet;
}
