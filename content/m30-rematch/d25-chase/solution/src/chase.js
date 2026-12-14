import { rootState, children, options } from './future.js';
import { pocket } from './pocket.js';
import { offers } from './offers.js';
import { skySearch } from './budget.js';
import { createPiece } from '../engine/pieces.js';

export function prove(rows, height, size) {
  const grid = Array.from({ length: height }, (_, y) =>
    Array.from({ length: 10 }, (_, x) => (rows[height - 1 - y] & (1 << x) ? '#' : null)),
  );
  const t = { grid, piece: createPiece('T'), hold: null, canHold: false, next: [] };
  return offers(t, skySearch).find((m) => m.cleared === size && m.spin === 'full');
}

export function chase(view, roots, size, depth = 5, width = 14) {
  if (!view.next.includes('T') && view.hold !== 'T' && view.piece.type !== 'T') return null;
  let front = roots.filter((m) => !m.cleared).map((move) => ({ ...rootState(view, move), move }));
  const ceiling = view.grid.length - 5;
  for (let d = 1; d <= depth; d++) {
    const ranked = [];
    for (const node of front) {
      if (node.rows.length > ceiling) continue;
      const nextT = node.hold === 'T' ? node.index : view.next.indexOf('T', node.index);
      if (nextT < 0 || nextT > node.index + (depth - d) + Number(!node.hold)) continue;
      const spot = pocket(node.rows, size);
      if (!spot || spot.missing > 4 * (depth - d)) continue;
      if (spot.ready && !spot.missing && options(node, view.next).some((b) => b.type === 'T')) {
        const reply = prove(node.rows, view.grid.length, size);
        if (reply && reply.stats.holes <= 2) {
          const path = [];
          for (let p = node; p; p = p.parent)
            path.unshift({ rows: p.rows, hold: p.hold, index: p.index });
          return { ...node.move, reason: size === 3 ? 'triple' : 'double', path, depth: d };
        }
      }
      if (d < depth) ranked.push({ ...node, value: spot.quality });
    }
    if (!ranked.length) break;
    ranked.sort((a, b) => b.value - a.value);
    const seen = new Set();
    front = [];
    for (const parent of ranked) {
      const key = [parent.hold, parent.index, ...parent.rows].join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      for (const child of children(parent, view.next, ceiling)) {
        if (!child.cleared) front.push({ ...child, move: parent.move, parent });
      }
      if (seen.size >= width) break;
    }
  }
  return null;
}
