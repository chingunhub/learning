import { TYPES } from '../engine/random.js';
import { patterns, pack, drop } from './patterns.js';

const poses = Object.fromEntries(TYPES.map((type) => [type, patterns(type)]));

export function rootState(view, move) {
  const swap = move.moves[0] === 'hold';
  return {
    rows: pack(move.grid),
    index: Number(swap && !view.hold),
    hold: swap ? view.piece.type : view.hold,
  };
}

export function options(state, next) {
  const { index, hold } = state;
  const current = next[index];
  if (!current) return [];
  const out = [{ type: current, index: index + 1, hold }];
  const swap = hold ?? next[index + 1];
  if (swap && swap !== current) {
    out.push({ type: swap, index: index + 1 + Number(!hold), hold: current });
  }
  return out;
}

export function children(state, next, ceiling = 20) {
  const choices = [];
  for (const branch of options(state, next)) {
    for (const pose of poses[branch.type]) {
      const placed = drop(state.rows, pose, ceiling);
      if (placed) choices.push({ ...placed, index: branch.index, hold: branch.hold });
    }
  }
  return choices;
}
