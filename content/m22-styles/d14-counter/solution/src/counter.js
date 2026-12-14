import { bestOf, masterValue } from './master.js';

export const GARBAGE = '#66768e';

export function inspect(grid) {
  let depth = 0;
  let cover = 0;
  let target = null;
  for (let row = 0; row < grid.length; row++) {
    if (!grid[row].includes(GARBAGE)) continue;
    depth++;
    if (target !== null) continue;
    const col = grid[row].indexOf(null);
    if (col < 0) continue;
    target = col;
    for (let y = 0; y < row; y++) {
      if (grid[y][col] !== null) cover++;
    }
  }
  return { depth, target, cover };
}

export function counter(view, roots) {
  const start = inspect(view.grid);
  const incoming = view.incoming ?? 0;
  const winner = bestOf(roots, (move) => {
    const end = inspect(move.grid);
    const dug = start.depth - end.depth;
    const urgent = Math.min(incoming, move.cleared);
    const top = Math.max(...move.stats.heights);
    return (
      masterValue(move, view.chain ?? 0) +
      24 * dug -
      6 * end.cover +
      9 * urgent -
      2 * Math.max(0, top + incoming - 14) ** 2
    );
  });
  if (!winner) return null;
  const removed = start.depth - inspect(winner.grid).depth;
  return { ...winner, removed, reason: removed ? 'dig' : start.cover ? 'uncover' : 'guard' };
}
