import { pack } from './patterns.js';
import { children } from './future.js';
import { lengths } from './area.js';
import { shape, weight, project, candidates } from './packing.js';

export function box(view, roots, budget = 1400) {
  const packed = pack(view.grid);
  if (packed.length > 4 || !roots.length) return null;
  const cells = packed.reduce((total, row) => total + weight(row), 0);
  const possible = lengths(view.grid, 10)
    .map((n) => ({ turns: n, h: (cells + 4 * n) / 10 }))
    .filter((x) => x.h <= 4 && x.h >= packed.length && x.h <= view.grid.length);
  const seen = new Set();
  const path = [];
  let used = 0;
  function solve(state, h) {
    if (!h) return true;
    if (used >= budget) return false;
    const key = [h, state.index, state.hold, ...state.rows].join('/');
    if (seen.has(key)) return false;
    seen.add(key);
    used++;
    const choices = children(state, view.next, h);
    for (const option of choices)
      option.value = shape(option.rows, h - option.cleared, option.hold);
    choices.sort((a, b) => b.value - a.value);
    for (const child of choices) {
      if (solve(child, h - child.cleared)) {
        path.unshift(child);
        return true;
      }
      if (used >= budget) break;
    }
    return false;
  }
  let fallback = null;
  for (const { turns, h } of possible) {
    const list = candidates(view, roots, h);
    if (list.length) fallback = list;
    if (turns > 7 || turns > view.next.length + 1) continue;
    for (const c of list) {
      if (solve(c.state, c.left))
        return { ...c.move, reason: 'solve', work: used, path: [c.state, ...path] };
      if (used >= budget) break;
    }
  }
  return fallback ? { ...project(fallback, view.next), reason: 'pack', work: used } : null;
}
