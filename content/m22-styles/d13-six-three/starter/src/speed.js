import { bestOf, stackValue, masterValue } from './master.js';
import { setUp } from './setups.js';

export function shaftValue(move) {
  // TODO: a gap on purpose, plus a small cost per input.
  return 0;
}

export function speed(view, roots, budget = 3, search) {
  // TODO: take opportunities, then work on the shaft.
  if (!roots.length) return null;
  return { ...bestOf(roots, shaftValue), reason: 'build' };
}
