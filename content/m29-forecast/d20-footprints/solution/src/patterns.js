import { SHAPES } from '../engine/pieces.js';
import { rotateRight } from '../engine/rotate.js';
import { rowMask } from './memo.js';

export const FULL = 1023;

export function pack(grid) {
  const rows = grid.map(rowMask).reverse();
  while (rows.length && !rows.at(-1)) rows.pop();
  return rows;
}

export function patterns(type) {
  const unique = new Map();
  let shape = SHAPES[type];
  for (let turn = 0; turn < 4; turn++) {
    const rows = shape
      .map((line) => rowMask(line.map((c) => (c ? 1 : null))))
      .reverse()
      .filter(Boolean);
    const used = rows.reduce((a, b) => a | b);
    const left = used & -used;
    for (let shift = 1; (shift * used) / left <= FULL; shift *= 2) {
      const moved = rows.map((row) => (row / left) * shift);
      unique.set(moved.join(','), moved);
    }
    shape = rotateRight(shape);
  }
  return [...unique.values()];
}

export function drop(rows, pose, ceiling = 20) {
  let bottom = rows.length;
  while (bottom > 0) {
    let blocked = false;
    for (let y = 0; y < pose.length; y++) {
      if (pose[y] & rows[bottom - 1 + y]) {
        blocked = true;
        break;
      }
    }
    if (blocked) break;
    bottom--;
  }
  if (bottom + pose.length > ceiling) return null;
  const placed = rows.slice();
  for (let i = 0; i < pose.length; i++) placed[bottom + i] |= pose[i];
  const after = placed.filter((row) => row !== FULL);
  return { rows: after, cleared: placed.length - after.length };
}
