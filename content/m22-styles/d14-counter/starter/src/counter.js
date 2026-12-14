import { bestOf, masterValue } from './master.js';

export const GARBAGE = '#66768e';

export function inspect(grid) {
  // TODO: follow the first accessible gap and count the whole layer.
  return { depth: 0, target: null, cover: 0 };
}

export function counter(view, roots) {
  // TODO: reward digging and leave room for incoming pressure.
  if (!roots.length) return null;
  return { ...bestOf(roots, (m) => masterValue(m)), removed: 0, reason: 'guard' };
}
