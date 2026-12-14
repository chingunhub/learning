import { turnOptions } from '../src/options.js';
import { createGrid } from '../engine/grid.js';
import { createPiece } from '../engine/pieces.js';
import { expect } from 'expect';

test(
  'Report · An O vanishes from the forecast',
  () => {
    const view = {
      grid: createGrid(),
      piece: createPiece('L'),
      next: ['O', 'S'],
      hold: 'T',
      canHold: true,
    };
    const [keep, swap] = turnOptions(view);
    expect([keep.next, swap.piece.type, swap.hold, swap.next]).toEqual([
      ['O', 'S'],
      'T',
      'L',
      ['O', 'S'],
    ]);
  },
  { hint: 'Follow the lifetime of the O. Has any move actually played it?' },
);
