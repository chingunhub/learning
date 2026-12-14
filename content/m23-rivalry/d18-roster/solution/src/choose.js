import { bestOf, masterValue, stackValue } from './master.js';
import { setUp } from './setups.js';
import { blueprint } from './blueprint.js';
import { adapt } from './adaptive.js';
import { perfect } from './perfect.js';
import { wide } from './wide.js';
import { speed } from './speed.js';
import { counter } from './counter.js';
import { offers } from './offers.js';
import { makeBudget } from './budget.js';

export const cast = ['master', 'perfect', 'wide', 'speed', 'counter', 'stacker', 'adaptive'];

export function stacker(roots) {
  return bestOf(roots, (move) => {
    const { heights, holes } = move.stats;
    const danger = Math.max(...heights) >= 15;
    if (danger || move.perfect) return stackValue(move);
    const side = heights.slice(0, 9);
    const base = Math.min(...side);
    const peak = Math.max(...side);
    const reward = move.cleared === 4 ? 48 : -6 * move.cleared;
    return reward + 2 * base - peak - 22 * holes - 6 * heights[9] - move.stats.bumpiness;
  });
}

export function choose(view, face, settings = {}) {
  if (!cast.includes(face)) return null;
  const meter = makeBudget(settings.searches ?? 7);
  const roots = offers(view, meter.search);
  if (!roots.length) return null;

  const budget = settings.finish ?? 48;
  const intent = face === 'adaptive' ? adapt(view, roots, view.tactic, Math.min(12, budget)) : null;
  const style = intent?.style ?? face;
  let pick;
  if (style === 'master') {
    const spin = roots.filter((m) => m.piece.type === 'T' && m.spin === 'full' && m.cleared);
    const clean = roots.filter((m) => m.perfect);
    if (clean.length) pick = bestOf(clean, stackValue);
    else if (spin.some((m) => m.cleared >= 2)) pick = bestOf(spin, (m) => masterValue(m));
    else if ((view.placed ?? 0) < 7 && !view.incoming)
      pick = blueprint(view, undefined, meter.search);
    if (!pick && spin.length) pick = bestOf(spin, (m) => masterValue(m));
    pick ??= setUp(view, roots, 4, meter.search);
  }
  if (style === 'perfect') pick = perfect(view, roots, budget);
  if (style === 'wide') pick = wide(view, roots);
  if (style === 'speed') pick = speed(view, roots, 3, meter.search);
  if (style === 'counter') pick = counter(view, roots);
  if (style === 'stacker') pick = stacker(roots);
  if (pick && settings.consider) pick = settings.consider(view, style, roots, pick);
  if (!pick) return null;
  const reason = pick.reason ?? (pick.reply ? 'setup' : pick.cleared ? 'clear' : 'build');
  return { moves: pick.moves, style, reason, intent, work: meter.report() };
}
