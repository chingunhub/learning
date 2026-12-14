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
  if (!view.piece || before.over) return view;
  for (const key of pending) {
    if (key === 'v') break;
    if (key === 'c') {
      const held = turnOptions(view)[1];
      if (!held) continue;
      view = { ...view, piece: held.piece, hold: held.hold, canHold: false, next: held.next };
    } else if (key === ' ') {
      if (!view.next.length || view.stopAtLock) break;
      const hit = simulateDrop(view.grid, view.piece);
      if (!hit || hit.cleared) break;
      const piece = createPiece(view.next[0]);
      if (collides(hit.grid, piece)) break;
      view = { ...view, grid: hit.grid, piece, next: view.next.slice(1), canHold: true };
    } else if (Object.hasOwn(steps, key)) {
      const moved = afterInput(view.grid, view.piece, steps[key]);
      if (moved) view.piece = moved;
    }
  }
  return view;
}
