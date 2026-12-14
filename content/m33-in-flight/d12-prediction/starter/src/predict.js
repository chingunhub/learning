import { afterInput } from '../cpu/turn.js';
import { simulateDrop } from '../cpu/simulate.js';
import { turnOptions } from '../cpu/options.js';
import { createPiece } from '../engine/pieces.js';
import { collides } from '../engine/collision.js';

const steps = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'cw',
  x: 'cw',
  z: 'ccw',
  a: 'half',
  ArrowDown: 'down',
};

export function predict(before, pending) {
  let view = { ...before };
  // TODO: Replay the known part of the turn on the copy.
  // An uncertain lock ends the whole prediction.
  return view;
}
