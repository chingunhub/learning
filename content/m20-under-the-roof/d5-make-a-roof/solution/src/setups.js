import { bestOf, masterValue } from './master.js';
import { offers } from './offers.js';
import { measure } from '../cpu/features.js';

// A fast filter. Near-complete rows suggest a window. A route proves it.
export function windows(grid) {
  let count = 0;
  for (const row of grid) {
    const gaps = row.filter((cell) => cell === null).length;
    if (gaps >= 1 && gaps <= 3) count++;
  }
  return count;
}

export function setUp(view, roots, budget = 4, search) {
  const chain = view.chain ?? 0;
  const fallback = bestOf(roots, (move) => masterValue(move, chain));
  if (!fallback || (fallback.difficult && fallback.cleared >= 2) || fallback.perfect || budget <= 0)
    return fallback;
  const holes = measure(view.grid).holes;
  const candidates = roots.filter(
    (m) =>
      m.after?.piece.type === 'T' &&
      !m.cleared &&
      m.stats.holes > holes &&
      m.stats.holes <= holes + 4 &&
      Math.max(...m.stats.heights) <= 12 &&
      windows(m.grid) >= 2,
  );
  // Cover a long shaft for a triple. A double usually needs just a little lip.
  const target = windows(view.grid) >= 3 ? 4 : 1;
  const cost = (m) => Math.abs(m.stats.holes - holes - target);
  candidates.sort((a, b) => cost(a) - cost(b) || a.moves.length - b.moves.length);
  let best = fallback;
  for (const move of candidates.slice(0, budget)) {
    const reply = bestOf(
      offers({ ...move.after, canHold: false }, search).filter(
        (next) => next.spin === 'full' && next.cleared >= 2,
      ),
      (next) => masterValue(next, chain),
    );
    if (!reply) continue;
    const value = reply.value - 2;
    if (value > best.value) best = { ...move, reply, value };
  }
  return best;
}
