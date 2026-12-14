import { TYPES } from '../engine/random.js';
import { patterns, pack, drop } from './patterns.js';

const poses = Object.fromEntries(TYPES.map((type) => [type, patterns(type)]));

export function rootState(view, move) {
  // TODO: The first move begins on the live board.
}

export function options(state, next) {
  // TODO: Keep first, then exchange if useful.
  return [];
}

export function children(state, next, ceiling = 20) {
  // TODO: Expand every legal footprint in each branch.
  return [];
}
