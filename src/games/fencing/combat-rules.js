/** Consume a telegraphed feint once. Both shownLine and line then describe its real target. */
export function takeFeint(ai, telegraph, random) {
  if (ai.pose !== 'telegraph' || !ai.willFeint || ai.t <= telegraph * 0.62) return false;
  ai.willFeint = false;
  ai.line = (ai.line + 1 + Math.min(1, Math.floor(random() * 2))) % 3;
  ai.shownLine = ai.line;
  ai.switchT = 0.25;
  return true;
}

/** The visible opening accounts for the 0.24 s it takes your own thrust to land. */
export function openingRemaining(pose, elapsed) {
  const duration = pose === 'stagger' ? 0.85 : pose === 'bitten' ? 0.7 : pose === 'recover' ? 0.55 : 0;
  return Math.max(0, duration - elapsed - 0.24);
}

/** An attack already under way keeps priority over a later opponent wind-up. */
export function hasAttackPriority(opponentPose) {
  return opponentPose !== 'telegraph' && opponentPose !== 'attack';
}

export function attackIsOutOfTurn(opponentPose, startedFirst) {
  return !startedFirst && !hasAttackPriority(opponentPose);
}

/** A phrase can award exactly one touch, even when both attack timers cross in one frame. */
export function claimTouch(state, mine) {
  if (state.phase !== 'live') return false;
  state.phase = 'touch';
  state.phaseT = 0;
  if (mine) state.myTouches++;
  else state.foeTouches++;
  return true;
}

/** A matching line only protects a blade that is free to defend. */
export function canParry(pose, guardLine, attackLine) {
  return pose !== 'lunge' && pose !== 'stagger' && guardLine === attackLine;
}

/** A deliberate last-moment change of guard earns extra time for the riposte.
 * Holding the same line still parries, but never refreshes this timing. */
export function timedParry(pose, guard, line, sinceChange) {
  return canParry(pose, guard, line) && sinceChange >= 0 && sinceChange <= 0.18;
}
