import { createPiece } from '../src/pieces.js';
import { createGrid } from '../src/grid.js';
import { findKick } from '../src/kicks.js';
import { expect } from 'expect';

test(
  'Report · No kick off the wall',
  () => {
    const piece = createPiece('O');
    piece.row = 6;
    piece.col = -1;
    const kicks = [
      [0, 0],
      [0, 1],
    ];
    const moved = findKick(createGrid(), piece, kicks);
    expect([moved?.row, moved?.col, piece.col]).toEqual([6, 0, -1]);
  },
  { hint: 'Read the candidate just before collides sees it.' },
);
