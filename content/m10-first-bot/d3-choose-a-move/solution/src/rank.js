import { measure } from './features.js';
import { simulateDrop } from './simulate.js';

export const WEIGHTS = { lines: 8, height: 0.5, holes: 6, bumpiness: 0.35 };

export function rankMoves(grid, candidates, weights = WEIGHTS) {
  const ranked = [];
  for (const candidate of candidates) {
    const result = simulateDrop(grid, candidate.piece);
    if (!result) continue;
    const stats = measure(result.grid);
    const value =
      weights.lines * result.cleared -
      weights.height * stats.height -
      weights.holes * stats.holes -
      weights.bumpiness * stats.bumpiness;
    ranked.push({ ...candidate, ...result, value });
  }
  return ranked.sort((a, b) => b.value - a.value);
}
