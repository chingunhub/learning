// Rehearse a list of inputs with the original engine. The viewer deliberately
// doesn't use your planner or spin detector to decide what actually happened.
import { move } from './cpu/turn.js';
import { turnOptions } from './cpu/options.js';
import { simulateDrop } from './cpu/simulate.js';
import { collides, dropDistance, spinKind } from './engine/collision.js';
import { createPiece } from './engine/pieces.js';
import { isEmptyGrid } from './engine/grid.js';

export function timeline(start, inputs) {
  const frames = [];
  let view = start,
    turned = false,
    kicked = false,
    previous = null;
  const frame = (input, extra = {}) => frames.push({ view, input, turned, kicked, ...extra });
  frame('Start');
  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i];
    if (previous) {
      if (!previous.next.length) {
        frame('No next piece', { error: true });
        break;
      }
      view = {
        ...previous,
        piece: createPiece(previous.next[0]),
        next: previous.next.slice(1),
        canHold: true,
      };
      previous = null;
      frame('Spawn');
    }
    if (collides(view.grid, view.piece)) {
      frame('Spawn blocked', { error: true });
      break;
    }
    if (input === 'hold') {
      const branch = turnOptions(view)[1];
      if (!branch) {
        frame('Hold refused', { error: true });
        break;
      }
      view = { ...view, ...branch, canHold: false };
      turned = kicked = false;
    } else if (input === 'drop') {
      if (dropDistance(view.grid, view.piece) > 0) turned = kicked = false;
      const result = simulateDrop(view.grid, view.piece);
      const spin = spinKind(view.grid, result.piece, turned, kicked);
      view = { ...view, piece: result.piece };
      frame(input, { spin, rows: result.cleared });
      view = { ...view, grid: result.grid, piece: null };
      previous = view;
      turned = kicked = false;
      frame('Lock', { spin, rows: result.cleared, perfect: isEmptyGrid(view.grid) });
      continue;
    } else {
      const test = { grid: view.grid, piece: view.piece, lockResets: 0, lockTimer: 0 };
      if (!move(test, input)) {
        frame(input + ' refused', { error: true });
        break;
      }
      view = { ...view, piece: test.piece };
      turned = test.lastTurn;
      kicked = turned && test.lastKicked;
    }
    frame(input);
  }
  return frames;
}
