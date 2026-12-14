import { straightDrops } from '../cpu/straight.js';
import { offers } from './offers.js';
import { finish } from './finish.js';

export function rowMask(row) {
  let bits = 0;
  for (let col = 0; col < row.length; col++) {
    if (row[col] !== null) bits |= 1 << col;
  }
  return bits;
}

export function stateKey(state, remaining) {
  const p = state.piece;
  return [
    remaining,
    p.type,
    p.row,
    p.col,
    p.rotation,
    state.hold ?? '-',
    Number(state.canHold),
    state.next.join(''),
    ...state.grid.map(rowMask),
  ].join('/');
}

export function shortFinish(view, turns, budget, remember = true) {
  const expand = (state) => offers(state, straightDrops);
  return finish(view, turns, budget, expand, remember ? stateKey : null);
}
