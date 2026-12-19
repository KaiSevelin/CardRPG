/** Toxicity is one persistent valued condition. Its third rung covers all later doses. */
export function toxicity(conditions = []) {
  return Math.min(3, Math.max(0, conditions.find(c => c.key === "toxicity")?.value ?? 0));
}

export function takeDose(conditions = []) {
  const value = Math.min(3, toxicity(conditions) + 1);
  return [...conditions.filter(c => c.key !== "toxicity"), { key: "toxicity", duration: null, value }];
}

export function doseRisk(level, { special, value }) {
  // Wild still fires normally. At the third rung only a printed Critical is safe.
  const wound = special === "miss";
  const taint = wound || (level >= 3 ? special !== "crit" : special === "wild" ? level >= 2 : !special && value < level - 1);
  return { taint, wound };
}

export function doseWarning(level) {
  return ["Negative or Miss", "Zero, Wild, negative or Miss", "Any face except Critical"][level - 1]
    + " adds Mind Taint. Miss also adds a Wound.";
}
