import { rankMoves, WEIGHTS } from './rank.js';
import { straightDrops } from './straight.js';

// TODO: Tune one cost at a time, then replay the same practice seeds.
// The final duel uses these weights with its reachable-move planner.
export const CHALLENGER = { ...WEIGHTS, holes: WEIGHTS.holes * 3 };

// Both sides of a paired trial use this move generator with their own weights.
export function trialMove(view, weights) {
  const drops = straightDrops(view.grid, view.piece);
  return rankMoves(view.grid, drops, weights)[0];
}
