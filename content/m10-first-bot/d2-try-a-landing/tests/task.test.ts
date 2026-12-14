import { expect } from 'expect';
import { createPiece } from '../engine/pieces.js';
import { boardFrom, scene } from '../src/scenarios.js';
import { simulateDrop } from '../src/simulate.js';

test(
  'a square drops to row 18 with all four colored cells',
  () => {
    const piece = createPiece('O');
    const result = simulateDrop(boardFrom([]), piece);
    expect(result.piece).toEqual({ ...piece, row: 18 });
    expect(result.cleared).toBe(0);
    expect(result.grid.flat().filter((c) => c === piece.color)).toHaveLength(4);
  },
  { hint: 'Add the drop distance to the starting row, then lock the resulting piece.' },
);

test(
  'a double closes the gap and returns an empty well',
  () => {
    const { grid, piece } = scene(1);
    const result = simulateDrop(grid, piece);
    expect(result.cleared).toBe(2);
    expect(result.grid).toEqual(boardFrom([]));
    expect(result.piece.row).toBe(18);
  },
  { hint: 'Keep the piece at its lock position. The returned grid is the board after the clear.' },
);

test(
  'the ledge stops a drop from reaching the floor',
  () => {
    const { grid, piece } = scene(2);
    expect(simulateDrop(grid, { ...piece, col: 0 }).piece.row).toBe(14);
  },
  { hint: 'Use the engine’s dropDistance so overhangs and walls count.' },
);

test(
  'dropping from midair or from rest records the absolute lock row',
  () => {
    const { grid, piece } = scene(1);
    for (const row of [11, 18]) {
      const result = simulateDrop(grid, { ...piece, row });
      expect(result.piece.row).toBe(18);
      expect(result.cleared).toBe(2);
      expect(result.grid).toEqual(boardFrom([]));
    }
  },
  {
    hint: 'A piece at row 11 travels seven rows to this gap. A piece at row 18 travels zero. Both lock at 18.',
  },
);

test(
  'a colliding start has no outcome',
  () => {
    const { grid, piece } = scene(2);
    expect(simulateDrop(grid, { ...piece, row: 16, col: 0 })).toBeNull();
    expect(simulateDrop(grid, { ...piece, col: -1 })).toBeNull();
  },
  { hint: 'Check the starting pose with collides before looking for a landing.' },
);

test(
  'two experiments share neither changed cells nor mutable rows',
  () => {
    const { grid, piece } = scene(1);
    const before = structuredClone({ grid, piece });
    const a = simulateDrop(grid, { ...piece, col: 0 });
    const b = simulateDrop(grid, piece);
    a.grid[0][0] = 'mark';
    expect({ grid, piece }).toEqual(before);
    expect(b.grid[0][0]).toBeNull();
  },
  { hint: 'Copy each row as well as the outer array before calling lockPiece or clearRows.' },
);
