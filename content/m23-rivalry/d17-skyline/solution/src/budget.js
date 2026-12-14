import { arrivals } from './arrivals.js';
import { landingKey, straightDrops } from '../cpu/straight.js';

export function skySearch(grid, piece) {
  const top = grid.findIndex((row) => row.some((c) => c !== null));
  const stop = (top < 0 ? grid.length : top) - 5;
  if (piece.row !== 0 || piece.rotation !== 0 || stop <= 0) return arrivals(grid, piece);
  const start = { ...piece, row: stop };
  const prefix = Array(stop).fill('down');
  const straight = new Map(straightDrops(grid, piece).map((m) => [landingKey(m.piece), m]));
  return arrivals(grid, start).map((m) => {
    const short = straight.get(landingKey(m.piece));
    if (m.spin === 'none' && short) return { ...short, spin: 'none' };
    return { ...m, moves: [...prefix, ...m.moves] };
  });
}

export function makeBudget(limit, thorough = skySearch) {
  let used = 0;
  let cheap = 0;
  function search(grid, piece) {
    if (used < limit) {
      used++;
      return thorough(grid, piece);
    }
    cheap++;
    return straightDrops(grid, piece);
  }
  return { search, report: () => ({ used, cheap }) };
}
