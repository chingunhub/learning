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
  // TODO: queue poses once and inspect every legal arrival for a distinct lock.
  return [];
}
