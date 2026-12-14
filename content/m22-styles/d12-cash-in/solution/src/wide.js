import { lanes, wallValue } from './lanes.js';
import { bestOf, stackValue } from './master.js';
import { offers } from './offers.js';
import { straightDrops } from '../cpu/straight.js';

export function continuation(move, depth = 2) {
  if (!move.after) return 0;
  const replies = offers(move.after, straightDrops);
  const good = replies.filter((next) => next.cleared === 1 && lanes(next.grid).residue === 3);
  const options = Math.min(4, good.length);
  if (depth === 1 || options === 0) return options;
  const next = good.slice(0, 4).map((reply) => continuation(reply, 1));
  return options + 6 + 3 * Math.max(...next);
}

export function wide(view, roots, target = 12) {
  if (!roots.length) return null;
  const now = bestOf(
    roots.filter((m) => m.perfect),
    stackValue,
  );
  if (now) return { ...now, reason: 'clear' };
  const { ready, peak } = lanes(view.grid);
  const danger = peak + (view.incoming ?? 0) >= 16;
  const spend = danger || ready >= target || (view.combo ?? 0) > 0;
  if (spend) {
    const clears = roots.filter((m) => m.cleared);
    const winner = bestOf(clears, (m) => {
      const room = lanes(m.grid);
      const keep = room.residue === 3 && m.cleared === 1;
      const bonus = keep ? 12 + 3 * continuation(m) : 0;
      return stackValue(m) + bonus + (danger ? 12 * m.cleared : 0);
    });
    if (winner) return { ...winner, reason: danger ? 'escape' : 'combo' };
  }
  if (danger) return { ...bestOf(roots, stackValue), reason: 'escape' };
  const builders = roots.filter((m) => !m.cleared);
  const ranked = (builders.length ? builders : roots).map((m) => ({ ...m, quality: wallValue(m) }));
  const candidates = ranked.sort((a, b) => b.quality - a.quality).slice(0, 6);
  const plan = bestOf(candidates, (move) => {
    if (!move.after) return wallValue(move);
    const next = bestOf(offers(move.after, straightDrops), wallValue);
    return 0.35 * move.quality + (next?.value ?? -500);
  });
  return { ...plan, reason: 'build' };
}
