import { advance } from './evidence.js';
import { collides, spinKind } from '../engine/collision.js';
import { pieceCells } from '../engine/pieces.js';
import { landingKey } from '../cpu/straight.js';
import { STEPS } from '../cpu/turn.js';

function inputs(node) {
  const route = [];
  while (node.parent) {
    route.push(node.input);
    node = node.parent;
  }
  route.reverse();
  while (route.at(-1) === 'down') route.pop();
  return [...route, 'drop'];
}

export function arrivals(grid, piece) {
  if (piece.row < -4 || collides(grid, piece)) return [];
  const visited = new Set();
  const landings = new Map();
  const queue = [];

  function visit(node) {
    const p = node.piece;
    if (p.row < -4) return;
    const key = [p.row, p.col, p.rotation].join(',');
    const newPose = !visited.has(key);
    if (newPose) {
      visited.add(key);
      queue.push(node);
    }
    if (collides(grid, { ...p, row: p.row + 1 }) && pieceCells(p).every((cell) => cell.row >= 0)) {
      const spin = spinKind(grid, p, node.turned, node.kicked);
      const id = landingKey(p) + ':' + spin;
      if (!landings.has(id)) landings.set(id, { piece: p, spin, moves: inputs(node) });
    }
  }

  visit({ piece, turned: false, kicked: false, parent: null });
  for (let head = 0; head < queue.length; head++) {
    const parent = queue[head];
    for (const input of STEPS) {
      const next = advance(grid, parent, input);
      if (next) visit({ ...next, input, parent });
    }
  }
  return [...landings.values()];
}
