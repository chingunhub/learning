import { createPiece } from '../engine/pieces.js';
import { turnOptions } from './options.js';
import { rankMoves, WEIGHTS } from './rank.js';
import { reachableDrops } from './search.js';
import { straightDrops } from './straight.js';

export function planTurn(view, width = 3, weights = WEIGHTS) {
  // TODO: Score the reachable first moves, then forecast one visible reply for each finalist.
  return null;
}
