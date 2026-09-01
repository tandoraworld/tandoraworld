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
    id: String(action.id || id()),
    npcSourceFeatureId: String(action.id || ""),
    npcSourceGroup: "actions",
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
  const featureGroups = ["traits", "actions", "bonusActions", "reactions", "legendaryActions", "lairActions"];
  sheet.customFeatures = featureGroups.flatMap((group) => (source[group] || []).map((feature) => ({
    id: String(feature.id || id()),
    npcSourceFeatureId: String(feature.id || ""),
    npcSourceGroup: group,
    name: feature.name || "NPC feature",
    source: `Converted ${source.kind === "monster" ? "monster" : "NPC"} · ${group}`,
    level: 0,
    uses: feature.chargesEnabled ? `${feature.chargesCurrent}/${feature.chargesMax}` : "",
    recharge: feature.chargeRecharge || "",
    description: feature.description || "",
  }))).filter((feature) => !sheet.attacks.some((attack) => attack.npcSourceFeatureId && attack.npcSourceFeatureId === feature.npcSourceFeatureId));
  if (source.description) sheet.bioEntries = [{
    id: id(), text: String(source.description), authorId: "", authorName: "DM", authorRole: "dm", createdAt: new Date().toISOString(),
  }];
  sheet.notes = [source.notes, source.inventory ? `Original NPC inventory:\n${source.inventory}` : ""].filter(Boolean).join("\n\n");
  return sheet;
}

function featureFromAttack(attack = {}) {
  const maximum = Math.max(0, Number(attack.maxCharges) || 0);
  return {
    id: String(attack.npcSourceFeatureId || attack.id || id()),
    name: String(attack.name || "NPC action"),
    description: String(attack.notes || ""),
    attackBonus: Number(attack.attackBonus) || 0,
    damage: String(attack.damage || ""),
    attackAuto: false,
    damageAuto: false,
    rollMode: "normal",
    chargesEnabled: attack.usesCharges === true,
    chargesMax: maximum,
    chargesCurrent: Math.min(maximum, Math.max(0, Number(attack.currentCharges) || 0)),
    chargeCost: 1,
    chargeRecharge: String(attack.rechargeNotes || attack.recharge || "Manual"),
    chargeNotes: String(attack.rechargeNotes || ""),
  };
}

function featureFromCustom(feature = {}) {
  const uses = String(feature.uses || "");
  const counts = uses.match(/(\d+)\s*\/\s*(\d+)/);
  return {
    id: String(feature.npcSourceFeatureId || feature.id || id()),
    name: String(feature.name || "NPC feature"),
    description: String(feature.description || ""),
    attackBonus: null,
    damage: "",
    attackAuto: false,
    damageAuto: false,
    rollMode: "normal",
    chargesEnabled: Boolean(counts || feature.recharge),
    chargesMax: counts ? Number(counts[2]) : 1,
    chargesCurrent: counts ? Number(counts[1]) : 1,
    chargeCost: 1,
    chargeRecharge: String(feature.recharge || "Manual"),
    chargeNotes: "",
  };
}

export function npcFromCharacterSheet(sheet = {}, originalCreature = {}) {
  const original = originalCreature?.data || originalCreature || {};
  const next = copy(original);
  next.name = String(sheet.identity?.name || next.name || "Converted NPC");
  next.kind = original.kind === "monster" ? "monster" : "npc";
  next.mode = "full";
  next.race = String(sheet.identity?.race || "");
  next.subrace = String(sheet.identity?.subrace || "");
  next.className = String(sheet.identity?.className || "");
  next.subclass = String(sheet.identity?.subclass || "");
  next.level = Math.max(1, Math.min(20, Number(sheet.identity?.level) || 1));
  next.background = String(sheet.training?.background || "");
  next.armorClass = Number(sheet.vitals?.armorClass) || 10;
  next.maximumHp = Math.max(1, Number(sheet.vitals?.maxHp) || 1);
  next.currentHp = Math.min(next.maximumHp, Math.max(0, Number(sheet.vitals?.currentHp) || 0));
  next.temporaryHp = Math.max(0, Number(sheet.vitals?.tempHp) || 0);
  next.speed = `${Number.parseInt(sheet.vitals?.speed, 10) || 30} ft.`;
  next.initiative = Number(sheet.vitals?.initiative) || 0;
  next.passivePerception = Number(sheet.vitals?.passivePerception) || 10;
  next.proficiencyBonus = Number(sheet.vitals?.proficiencyBonus) || 2;
  next.abilities = { ...(next.abilities || {}), ...(sheet.abilities || {}) };
  next.conditions = Array.isArray(sheet.conditions) ? [...sheet.conditions] : [];
  next.spells = (sheet.spells || []).map((spell) => spell.name).filter(Boolean).join(", ");
  next.spellSlots = (sheet.spellSlots || []).map((slot) => Math.max(0, (Number(slot.max) || 0) - (Number(slot.used) || 0)));
  next.inventory = (sheet.inventory || []).map((item) => `${item.name || "Item"}${Number(item.quantity) > 1 ? ` ×${item.quantity}` : ""}`).join("\n");
  next.notes = String(sheet.notes || "");
  next.description = (sheet.bioEntries || []).filter((entry) => entry.authorRole === "dm").map((entry) => entry.text).filter(Boolean).join("\n\n") || String(next.description || "");
  next.activeRoster = false;
  next.actions = (sheet.attacks || []).map(featureFromAttack);
  for (const group of ["traits", "bonusActions", "reactions", "legendaryActions", "lairActions"]) next[group] = [];
  for (const feature of sheet.customFeatures || []) {
    const group = ["traits", "actions", "bonusActions", "reactions", "legendaryActions", "lairActions"].includes(feature.npcSourceGroup)
      ? feature.npcSourceGroup : "traits";
    next[group].push(featureFromCustom(feature));
  }
  return next;
}
