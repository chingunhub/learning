import { trace } from '../src/evidence.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
import { expect } from 'expect';

test(
  'Report · Same landing, same reward?',
  () => {
    const grid = boardFrom(['###..#####', '####.#####']);
    const piece = createPiece('S');
    const high = trace(grid, piece, ['left', 'cw', 'drop']);
    const low = trace(grid, { ...piece, row: 17 }, ['cw', 'drop']);
    expect([high.spin, low.spin]).toEqual(['none', 'mini']);
  },
  {
    hint: 'A successful turn leaves evidence. Under which conditions does that evidence reach the scorer?',
  },
);
