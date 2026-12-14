import { pack } from './patterns.js';
import { children } from './future.js';
import { lengths } from './area.js';
import { shape, weight, project, candidates } from './packing.js';

export function box(view, roots, budget = 1400) {
  const seen = new Set();
  const path = [];
  let used = 0;

  function solve(state, height) {
    // TODO: Goal, budget and duplicate check. Visit better shapes first.
    return false;
  }
  // TODO: Try the eligible boxes and keep the best available first move.
  return null;
}
