import { lanes, wallValue } from './lanes.js';
import { bestOf, stackValue } from './master.js';
import { offers } from './offers.js';
import { straightDrops } from '../cpu/straight.js';

export function continuation(move, depth = 2) {
  // TODO: count the useful replies and inspect a second turn.
  return 0;
}

export function wide(view, roots, target = 12) {
  // TODO: take a perfect clear, spend, escape or keep building.
  if (!roots.length) return null;
  return { ...bestOf(roots, wallValue), reason: 'build' };
}
