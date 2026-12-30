const WINDOW_MS = 3500;
const BONUS_MS = 3000;

/** Fraction of the rolling shot window left on the game clock. */
export function comboTimeLeft(combo, now) {
  if (!combo.n || now < combo.t) return 0;
  return Math.max(0, 1 - (now - combo.t) / WINDOW_MS);
}

export function advanceCombo(previous, now, canSave, saveUntil) {
  const n = comboTimeLeft(previous, now) ? previous.n + 1 : 1;
  return {
    combo: { n, t: now },
    saveUntil: n === 3 && canSave ? Math.max(now, saveUntil) + BONUS_MS : saveUntil
  };
}
