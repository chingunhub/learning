import { GARBAGE } from '../rivals/counter.js';

export function start(mode) {
  const rise = mode === 'dig' ? 6 : 0;
  return { rise, dug: 0, sent: rise, due: 4000, waiting: 0, done: false };
}

export function climb(mode, state, note, ms) {
  const removed = new Set(note.cells.filter((c) => c.color === GARBAGE).map((c) => c.row));
  const dug = state.dug + removed.size;
  if (mode === 'dig') {
    const rise = Math.min(removed.size, 20 - state.sent);
    return { ...state, dug, rise, sent: state.sent + rise, done: dug >= 20 };
  }

  let { due, waiting } = state;
  while (due <= ms) {
    waiting++;
    due += Math.max(1000, 4000 - 250 * Math.floor(due / 10000));
  }
  const rise = note.rows ? 0 : Math.min(4, waiting);
  return { ...state, due, dug, rise, waiting: waiting - rise, sent: state.sent + rise };
}
