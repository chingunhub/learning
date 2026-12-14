import { move } from '../cpu/turn.js';
import { dropDistance, spinKind } from '../engine/collision.js';

export function advance(grid, before, input) {
  if (input === 'drop') {
    const distance = dropDistance(grid, before.piece);
    const piece = { ...before.piece, row: before.piece.row + distance };
    const turned = distance === 0 && before.turned;
    const kicked = turned && before.kicked;
    return { piece, turned, kicked, spin: spinKind(grid, piece, turned, kicked) };
  }
  const trial = { grid, piece: before.piece, lockTimer: 0, lockResets: 0 };
  if (!move(trial, input)) return null;
  const turned = trial.lastTurn;
  return { piece: trial.piece, turned, kicked: turned && trial.lastKicked };
}

export function trace(grid, piece, moves) {
  if (moves.at(-1) !== 'drop') return null;
  let state = { piece, turned: false, kicked: false };
  for (const input of moves) {
    if (state.spin !== undefined) return null;
    state = advance(grid, state, input);
    if (!state) return null;
  }
  return state;
}
