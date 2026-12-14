import { expect } from 'expect';
import * as subject from '../src/headroom.js';
import { createPiece } from '../engine/pieces.js';
import { createGrid } from '../engine/grid.js';
function blocked(row) {
  const grid = createGrid();
  grid[row][4] = 'rock';
  return { grid, piece: Object.freeze(createPiece('T')), over: true, score: 1200 };
}

test(
  'Danger depends on rows 0, 1 and 2, before clearing',
  () => {
    expect(subject.inDanger(blocked(2).grid)).toBe(true);
    expect(subject.inDanger(blocked(3).grid)).toBe(false);
    expect(subject.inDanger([[null, 'ice']])).toBe(true);
    expect(subject.inDanger([])).toBe(false);
  },
  { hint: 'Read three rows from the top. Look for a non-null cell anywhere in them.' },
);

test(
  'A peak in row 1 leaves room for the T one row higher',
  () => {
    const g = blocked(1);
    const before = g.piece;
    expect(subject.rescue(g)).toBe(true);
    expect(g.over).toBe(false);
    expect(g.piece).toEqual({ ...before, row: -1 });
    expect(before.row).toBe(0);
    expect(g.score).toBe(1200);
    expect(g.grid[1][4]).toBe('rock');
  },
  { hint: 'A normal T spans rows 0 and 1. At −1 only the lower row is visible.' },
);

test(
  'A roof in row 0 refuses the second spawn without climbing past it',
  () => {
    const g = blocked(0);
    const piece = g.piece;
    expect(subject.rescue(g)).toBe(false);
    expect(g.piece).toBe(piece);
    expect(g.over).toBe(true);
  },
  { hint: 'Test exactly one copy. Keep the original object on failure.' },
);

test(
  'An active piece and an invisible candidate are both left alone',
  () => {
    const g = blocked(1);
    g.over = false;
    expect(subject.rescue(g)).toBe(false);
    expect(g.piece.row).toBe(0);
    g.piece = { ...g.piece, row: -2 };
    g.over = true;
    expect(subject.rescue(g)).toBe(false);
    expect(g.piece.row).toBe(-2);
  },
  {
    hint: 'Some part of the piece must be visible after the move. Start with a guard for ordinary play.',
  },
);
