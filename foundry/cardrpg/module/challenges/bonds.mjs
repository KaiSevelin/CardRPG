/** Shared spell contracts. Durations count rounds, not the controller's turns. */
export const summons = {
  "Call the Unquiet": ["Risen Corpse",2,0],
  "The Risen Rank": ["Risen Rank",3,1],
  "Animate Object": ["Animated Object",3,0],
  "Elemental Servant": ["Elemental Servant",3,0],
  "Illusory Servant": ["Illusory Servant",2,3]
};
export const commands = {
  "Dominate Beast": ["presence",5,"beast"],
  "Possession": ["presence",7,"npc"],
  "Command Undead": ["lore",5,"undead"],
  "Control Demon": ["presence",7,"demon"]
};
export const controlSpells = new Set([...Object.keys(summons), ...Object.keys(commands),
  "Banish","Sever the Bond","The Grave's Bargain"]);
export const grades = ["None","Lesser","Greater","Exalted"];
export function fitsVessel(monster, vessel) {
  const shape = monster?.vesselRequirement?.trim().toLowerCase();
  return !!monster?.binding && vessel?.vessel >= monster.binding
    && (!shape || shape === vessel.vesselForm?.trim().toLowerCase());
}
export function familyOf(system) {
  if (system.family) return system.family;
  const kind = system.kind?.split(".")[0] ?? "";
  if (/^(imp|tempter|div|djinn|wanderer|watcher|incubus|cambion|estrie|gheul|naga|demon)$/.test(kind)) return "demon";
  if (/risen|revenant|undead|skeleton|zombie|draug|wight|strigoi|ghost/.test(kind)) return "undead";
  if (/wolf|hound|horse|dog|bear|spider|beetle|boar|snake|beast|rat\b|lion|leopard|cat\b/.test(kind)) return "beast";
  return "npc";
}
export function concentrationDC(loss, threshold = 5) {
  return loss <= 0 ? 0 : loss >= threshold ? 7 : 5;
}
export function permitsControl(system, required) {
  return system.kind !== "familiar" && (required === "npc" || familyOf(system) === required);
}
export function expired(source, round) {
  return source?.until != null && round >= source.until;
}
export function lostControl(conditions, hp) {
  return hp <= 0 || !conditions.some(c => c.key === "controlling")
    || conditions.some(c => c.key === "unconscious");
}
