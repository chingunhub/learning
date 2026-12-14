import { bestOf, masterValue } from './master.js';
import { offers } from './offers.js';
import { measure } from '../cpu/features.js';

export function windows(grid) {
  // TODO: count the near-finished rows.
  return 0;
}

export function setUp(view, roots, budget = 4, search) {
  // Keep this plan unless you can prove a better one.
  const fallback = bestOf(roots, (move) => masterValue(move, view.chain ?? 0));
  // TODO: shortlist roofs, look for a full T spin, then compare.
  return fallback;
}
