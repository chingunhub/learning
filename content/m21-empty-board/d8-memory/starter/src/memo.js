import { straightDrops } from '../cpu/straight.js';
import { offers } from './offers.js';
import { finish } from './finish.js';

export function rowMask(row) {
  // TODO: one bit per column.
  return 0;
}

export function stateKey(state, remaining) {
  // TODO: what needs to be identical for a dead end to apply?
  return '';
}

export function shortFinish(view, turns, budget, remember = true) {
  // TODO: search with straight drops and optional memory.
  return { status: 'none', plan: [], used: 0, hits: 0 };
}
