import { measure } from '../cpu/features.js';

export function lanes(grid) {
  const { heights, holes } = measure(grid);
  let ready = 0;
  for (let y = grid.length - 1; y >= 0; y--) {
    if (grid[y].slice(0, 6).includes(null)) break;
    ready++;
  }
  let residue = 0;
  for (const row of grid) residue += row.slice(6).filter((c) => c !== null).length;
  let rough = 0;
  for (let i = 1; i < 6; i++) rough += Math.abs(heights[i] - heights[i - 1]);
  return { ready, residue, rough, holes, peak: Math.max(...heights) };
}

export function wallValue(move) {
  const { ready, residue, rough, holes, peak } = lanes(move.grid);
  const gap = residue === 3 ? 0 : residue < 3 ? 1 : 4;
  return 4 * ready - 15 * gap - 3 * rough - 24 * holes - 3 * peak - 40 * move.cleared;
}
