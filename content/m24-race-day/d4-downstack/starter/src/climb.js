import { GARBAGE } from '../rivals/counter.js';

export function start(mode) {
  // TODO: supply the first Dig rows.
  return { rise: 0, dug: 0, sent: 0, due: 4000, waiting: 0, done: false };
}

export function climb(mode, state, note, ms) {
  // TODO: count grey rows. Replenish them or collect deadlines.
  return { ...state, rise: 0 };
}
