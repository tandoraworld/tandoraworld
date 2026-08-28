const makeId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export function normalizeBacklashOutcome(outcome = {}, index = 0) {
  return {
    id: String(outcome.id || makeId()),
    match: String(outcome.match || outcome.roll || index + 1).trim(),
    label: String(outcome.label || `Result ${index + 1}`).trim(),
    description: String(outcome.description || outcome.effect || "").trim(),
  };
}

export function normalizeBacklashConfig(source = {}) {
  return {
    backlashName: String(source.backlashName || "Backlash").trim(),
    backlashTrigger: String(source.backlashTrigger || "When this release is used").trim(),
    backlashRollFormula: String(source.backlashRollFormula || "").trim(),
    backlashAskDm: source.backlashAskDm === true,
    backlashSaveAbility: String(source.backlashSaveAbility || ""),
    backlashSaveDc: Math.max(1, Math.floor(Number(source.backlashSaveDc) || 10)),
    backlashDamage: String(source.backlashDamage || "").trim(),
    backlashDamageType: String(source.backlashDamageType || "").trim(),
    backlashSuccessDamage: ["none", "half", "full"].includes(source.backlashSuccessDamage) ? source.backlashSuccessDamage : "none",
    backlashFailureEffect: String(source.backlashFailureEffect || "").trim(),
    backlashSuccessEffect: String(source.backlashSuccessEffect || "").trim(),
    backlashOutcomes: Array.isArray(source.backlashOutcomes)
      ? source.backlashOutcomes.map(normalizeBacklashOutcome)
      : [],
  };
}

function matcherIncludes(match, result) {
  const normalized = String(match || "").replace(/\s+/g, "");
  if (!normalized) return false;
  return normalized.split(",").some((piece) => {
    if (/^\d+$/.test(piece)) return Number(piece) === result;
    const range = piece.match(/^(\d+)-(\d+)$/);
    if (range) return result >= Number(range[1]) && result <= Number(range[2]);
    const above = piece.match(/^(\d+)\+$/);
    if (above) return result >= Number(above[1]);
    const below = piece.match(/^<=(\d+)$/);
    if (below) return result <= Number(below[1]);
    return false;
  });
}

export function backlashOutcomeForRoll(outcomes, result) {
  return (Array.isArray(outcomes) ? outcomes : []).find((outcome) => matcherIncludes(outcome.match, Number(result))) || null;
}
