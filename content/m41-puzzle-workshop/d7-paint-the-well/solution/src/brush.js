import { BLANK } from './rules.js';

export function paint(rows, cells, ink) {
  const next = rows.slice();
  for (const [r, c] of cells) {
    if (!Number.isInteger(r) || !Number.isInteger(c)) continue;
    if (r < 0 || r >= next.length || c < 0 || c >= next[r].length) continue;
    const row = next[r];
    next[r] = row.slice(0, c) + ink + row.slice(c + 1);
  }
  return next;
}

export function lift(rows, hole) {
  if (rows[0] !== BLANK || !Number.isInteger(hole) || hole < 0 || hole >= BLANK.length) return null;
  const bottom = '#'.repeat(hole) + '.' + '#'.repeat(BLANK.length - hole - 1);
  return [...rows.slice(1), bottom];
}
