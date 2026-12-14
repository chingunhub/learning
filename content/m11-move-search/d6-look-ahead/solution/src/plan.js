import { createPiece } from '../engine/pieces.js';
import { turnOptions } from './options.js';
import { rankMoves, WEIGHTS } from './rank.js';
import { reachableDrops } from './search.js';
import { straightDrops } from './straight.js';

export function planTurn(view, width = 3, weights = WEIGHTS) {
  const roots = [];
  for (const option of turnOptions(view)) {
    const choices = reachableDrops(view.grid, option.piece);
    for (const move of rankMoves(view.grid, choices, weights)) {
      roots.push({ ...move, moves: [...option.moves, ...move.moves], nextType: option.next[0] ?? null });
    }
  }
  roots.sort((a, b) => b.value - a.value);
  if (!roots.length) return null;
  if (width === 0) return { ...roots[0], forecast: 0, total: roots[0].value };

  let best = null;
  for (const root of roots.slice(0, width)) {
    let forecast = 0;
    if (root.nextType) {
      const spawn = createPiece(root.nextType);
      const replies = rankMoves(root.grid, straightDrops(root.grid, spawn), weights);
      forecast = replies[0]?.value ?? -Infinity;
    }
    const total = root.value + 0.5 * forecast;
    if (best === null || total > best.total) best = { ...root, forecast, total };
  }
  return best;
}
