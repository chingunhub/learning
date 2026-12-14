import { frame, verdict } from './frame.js';
import { settle } from './settle.js';
import { resolveZone } from './zone.js';
import { timeLeft } from './charge.js';
import { forget, arm, drive } from './pilot.js';
import { humanTurn, think, opposite } from './inputPhase.js';

export function step(match, dt, keys = [], ask = think, target = opposite) {
  const hits = [];
  // TODO: Guard the clock, then tick once for the whole room.

  function apply(turns) {
    // TODO: Resolve as one batch. Pair each receipt with its landing.
  }

  // TODO: Expire all overdue Zones. Apply the first batch.
  // TODO: Advance each living seat independently. Apply the second batch.
  // TODO: Decide the result only after everyone has had a chance to act.
  return hits;
}
