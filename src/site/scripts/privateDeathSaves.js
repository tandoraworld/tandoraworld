export function deathSaveOutcomeForRoll(value) {
  const roll = Math.min(20, Math.max(1, Math.floor(Number(value) || 1)));
  if (roll === 20) return { roll, outcome: "critical-success", marks: 3, successes: 3, failures: 0 };
  if (roll >= 10) return { roll, outcome: "success", marks: 1, successes: 1, failures: 0 };
  if (roll === 1) return { roll, outcome: "critical-failure", marks: 2, successes: 0, failures: 2 };
  return { roll, outcome: "failure", marks: 1, successes: 0, failures: 1 };
}

export function deathSaveTotals(entries, sheetId = "") {
  return (Array.isArray(entries) ? entries : [])
    .filter((entry) => !sheetId || entry?.sheet_id === sheetId)
    .reduce((totals, entry) => {
      const marks = Math.max(1, Number(entry?.marks) || 1);
      if (["success", "critical-success"].includes(entry?.outcome)) totals.successes += marks;
      else if (["failure", "critical-failure"].includes(entry?.outcome)) totals.failures += marks;
      return totals;
    }, { successes: 0, failures: 0 });
}
