import { arrivals } from './arrivals.js';
import { landingKey, straightDrops } from '../cpu/straight.js';

export function skySearch(grid, piece) {
  // TODO: descend through open air, then restore the inputs.
  return [];
}

export function makeBudget(limit, thorough = skySearch) {
  // TODO: share a pair of counters across the two returned functions.
  return { search: thorough, report: () => ({ used: 0, cheap: 0 }) };
}
