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
    // TODO: prune, count the work and return a list, null or 'limit'.
    return null;
  }

  const plan = visit(view, turns);
  const status = plan === 'limit' ? 'limit' : plan ? 'solved' : 'none';
  return { status, plan: Array.isArray(plan) ? plan : [], used, hits };
}
