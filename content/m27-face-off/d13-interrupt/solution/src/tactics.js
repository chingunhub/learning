import { expert as choose } from '../rivals/expert.js';
import { bestOf, masterValue } from '../rivals/master.js';

export function consider(view, style, roots, pick) {
  if (pick.perfect) return pick;
  const clean = bestOf(
    roots.filter((m) => m.perfect),
    masterValue,
  );
  if (clean) return { ...clean, reason: 'empty' };

  if (style === 'wide' && !view.combo && !pick.cleared) {
    const slot = roots.filter((m) => m.piece.type === 'T' && m.spin === 'full' && m.cleared >= 2);
    const spin = bestOf(slot, masterValue);
    if (spin) return { ...spin, reason: 'borrow' };
  }

  const chain = view.chain >= 4 && pick.cleared > 0 && !pick.difficult;
  const combo = view.combo >= 3 && !pick.cleared;
  if (!chain && !combo) return pick;
  const safe = roots.filter(
    (m) =>
      m.cleared &&
      (m.difficult || !view.chain) &&
      m.stats.holes <= pick.stats.holes + 1 &&
      Math.max(...m.stats.heights) <= Math.max(...pick.stats.heights) + 1,
  );
  const save = bestOf(safe, (m) => masterValue(m, view.chain));
  if (save) return { ...save, reason: 'protect' };
  if (view.bank && view.room <= 5) return { moves: ['release'], reason: 'make room' };
  return pick;
}

export function coach(view, face, settings = {}) {
  const plan = choose(view, face, { ...settings, consider });
  if (!plan) {
    if (view.bank) return { moves: ['release'], style: face, reason: 'escape' };
    return null;
  }
  if (view.active || view.charge < 6) return plan;
  if (view.charge >= 18 || view.incoming >= 4 || view.room <= 5) {
    return { ...plan, moves: ['activate', ...plan.moves] };
  }
  return plan;
}
