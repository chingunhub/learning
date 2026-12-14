import { FULL } from './patterns.js';
import { children, rootState } from './future.js';

export function weight(n) {
  let k = 0;
  while (n) {
    k++;
    n &= n - 1;
  }
  return k;
}

export function shape(rows, height, hold) {
  if (height === 0) return 200;
  let holes = 0,
    used = 0,
    solid = FULL;
  for (let i = height - 1; i >= 0; i--) {
    const row = rows[i] ?? 0;
    holes += weight(used & ~row);
    solid &= row;
    used |= row;
  }
  let edge = 0;
  for (let i = 1; i < 1024 && solid & i; i *= 2) edge++;
  for (let i = 512; i && solid & i; i >>= 1) edge++;
  const changes = weight(used ^ ((used << 1) & FULL)) - Number(used & 1);
  return (
    6 * edge + 2 * weight(solid) - 2 * weight(used) - 22 * holes - changes + (hold === 'I' ? 3 : 0)
  );
}

export function candidates(view, roots, height) {
  const list = [];
  for (const move of roots) {
    const state = rootState(view, move);
    const left = height - move.cleared;
    if (state.rows.length > left) continue;
    list.push({ move, state, left, value: shape(state.rows, left, state.hold) });
  }
  return list.sort((a, b) => b.value - a.value);
}

export function project(candidates, next, width = 10) {
  let best = candidates[0];
  let front = candidates;
  for (let depth = 1; depth <= 3; depth++) {
    const seen = new Set();
    const out = [];
    for (const node of front) {
      const { state, left, move } = node;
      const key = [left, state.index, state.hold, ...state.rows].join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      for (const child of children(state, next, left)) {
        const h = left - child.cleared;
        const value = shape(child.rows, h, child.hold);
        out.push({ move, state: child, left: h, value });
      }
      if (seen.size >= width) break;
    }
    if (!out.length) break;
    front = out.sort((a, b) => b.value - a.value);
    best = front[0];
  }
  return best?.move;
}
