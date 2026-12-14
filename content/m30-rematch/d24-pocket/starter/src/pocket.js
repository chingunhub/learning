import { weight } from './packing.js';

export function pocket(rows, size) {
  let best = null;
  for (let base = Math.max(0, rows.length - 6); base < rows.length; base++) {
    const low = rows[base];
    const mid = rows[base + 1] ?? 0;
    const high = rows[base + 2] ?? 0;
    const ledge = rows[base + 3] ?? 0;
    const roof = rows[base + 4] ?? 0;
    // TODO: Count missing cells. Look for room on both sides of every centre.
    // TODO: Check the entry, exclude buried holes and score surviving shapes.
  }
  return best;
}
