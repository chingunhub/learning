import { measure } from './features.js';
import { simulateDrop } from './simulate.js';

export const WEIGHTS = { lines: 8, height: 0.5, holes: 6, bumpiness: 0.35 };

export function rankMoves(grid, candidates, weights = WEIGHTS) {
  // TODO: Return the playable candidates, best first. Each record also carries grid, cleared and value.
  return [];
}
