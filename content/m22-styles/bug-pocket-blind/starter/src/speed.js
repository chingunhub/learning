import { bestOf, stackValue, masterValue } from './master.js';
import { setUp } from './setups.js';

export function shaftValue(move) {
  const { holes, heights } = move.stats;
  const sides = heights.filter((_, x) => x !== 6);
  let rough = 0;
  for (let x = 1; x < sides.length; x++) rough += Math.abs(sides[x] - sides[x - 1]);
  const ready = Math.min(...sides);
  return (
    2 * Math.min(4, ready) -
    1.5 * rough -
    20 * holes -
    Math.max(...sides) -
    7 * heights[6] -
    8 * move.cleared -
    0.2 * move.moves.length
  );
}

export function speed(view, roots, budget = 3, search) {
  if (!roots.length) return null;
  const best = bestOf(
    roots.filter((m) => m.perfect),
    stackValue,
  );
  if (best) return { ...best, reason: 'clear' };
  const underFire =
    view.incoming >= 5 || view.grid.slice(0, 5).some((row) => row.some((c) => c !== null));
  if (underFire) return { ...bestOf(roots, stackValue), reason: 'escape' };

  const spins = roots.filter((m) => view.piece.type === 'T' && m.spin === 'full' && m.cleared);
  if (spins.length) return { ...bestOf(spins, (m) => masterValue(m)), reason: 'spin' };
  const quads = roots.filter((m) => m.cleared === 4);
  if (quads.length) return { ...bestOf(quads, stackValue), reason: 'quad' };
  const plan = setUp(view, roots, budget, search);
  if (plan?.reply) return { ...plan, reason: 'setup' };
  return { ...bestOf(roots, shaftValue), reason: 'build' };
}
