export function isCreatureRoll(entry) {
  return entry?.actorType === "creature" || (!entry?.sheetId && Boolean(entry?.creatureId));
}

export function visibleRollHistory(entries, showCreatureRolls = true) {
  const history = Array.isArray(entries) ? entries : [];
  return showCreatureRolls ? history : history.filter((entry) => !isCreatureRoll(entry));
}

export function rollHistorySummary(entries, showCreatureRolls = true) {
  const history = Array.isArray(entries) ? entries : [];
  const visible = visibleRollHistory(history, showCreatureRolls);
  return {
    visible,
    visibleCount: visible.length,
    hiddenCreatureCount: history.length - visible.length,
  };
}
