import { lengths } from './area.js';
import { offers } from './offers.js';

export function finish(view, turns, budget, expand = offers, key = null) {
  let used = 0;
  let hits = 0;
  const dead = new Set();

  function known(state, remaining) {
    if (!key || !dead.has(key(state, remaining))) return false;
    hits++;
    return true;
  }

  function remember(state, remaining) {
    if (key) dead.add(key(state, remaining));
  }

  function visit(state, remaining) {
    if (!state || !lengths(state.grid, remaining).length) return null;
    if (known(state, remaining)) return null;
    if (used >= budget) return 'limit';
    used++;
    const choices = expand(state);
    const win = choices.find((m) => m.perfect);
    if (win) return [win];
    for (const move of choices) {
      const rest = visit(move.after, remaining - 1);
      if (rest === 'limit') return 'limit';
      if (rest) return [move, ...rest];
    }
    remember(state, remaining);
    return null;
  }

  const plan = visit(view, turns);
  const status = plan === 'limit' ? 'limit' : plan ? 'solved' : 'none';
  return { status, plan: Array.isArray(plan) ? plan : [], used, hits };
}
