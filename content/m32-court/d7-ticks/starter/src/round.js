import { roster } from '../modes/roster.js';
import { prepare } from '../modes/rehearse.js';
import { step } from '../modes/duel.js';

export const tickMs = 20;

export function round(room, seed) {
  // TODO: Both seats are human. Configure the rule before the first tick.
  return null;
}

export function advance(world, elapsed, read = () => [], done = () => {}) {
  const hits = [];
  // TODO: Accumulate time. Read, step and notify for each complete tick.
  return hits;
}
