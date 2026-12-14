import { expect } from 'expect';
import * as subject from '../src/predict.js';
import { createPiece } from '../engine/pieces.js';
import { createGrid } from '../engine/grid.js';
const { predict } = subject;
const start = (type = 'T') => ({
  grid: createGrid(),
  piece: createPiece(type),
  hold: null,
  next: ['I', 'O', 'Z'],
  canHold: true,
  stopAtLock: false,
  over: false,
  lines: 42,
});

test(
  'A drawing can be rebuilt any number of times',
  () => {
    const a = start(),
      save = structuredClone(a);
    const keys = ['ArrowLeft', 'up:ArrowLeft', 'ArrowUp', 'ArrowDown'];
    const b = predict(a, keys);
    expect(b.piece).toMatchObject({ col: 2, row: 1, rotation: 1 });
    expect(b.lines).toBe(42);
    expect(predict(a, keys)).toEqual(b);
    expect(a).toEqual(save);
    expect(keys).toHaveLength(4);
    expect(predict(a, ['x', 'z', 'a']).piece.rotation).toBe(2);
    for (const v of [
      { ...a, over: true },
      { ...a, piece: null },
    ]) {
      const p = predict(v, keys);
      expect(p).toEqual(v);
      expect(p).not.toBe(v);
    }
  },
  { hint: 'Rebuild from a new copy on every picture, and guard missing pieces before replay.' },
);

test(
  'A wall can refuse one move without swallowing the rest',
  () => {
    const a = start('O');
    a.piece.col = 0;
    expect(predict(a, ['ArrowLeft', 'up:ArrowLeft', 'ArrowRight']).piece.col).toBe(1);
    expect(predict(a, ['ArrowRight', 'v', 'ArrowRight']).piece.col).toBe(1);
  },
  { hint: 'Distinguish a blocked step from crossing an unknown turn boundary.' },
);

test(
  'Hold, drop and swap can all be in the same window',
  () => {
    const a = start(),
      save = structuredClone(a);
    const b = predict(a, ['c', 'c', ' ', 'c', 'ArrowLeft']);
    expect(b.piece).toMatchObject({ type: 'T', col: 2 });
    expect(b.hold).toBe('O');
    expect(b.next).toEqual(['Z']);
    expect(b.canHold).toBe(false);
    expect(b.grid.flat().filter(Boolean)).toHaveLength(4);
    expect(a).toEqual(save);
    expect(predict(a, [' ']).canHold).toBe(true);
  },
  {
    hint: 'Use the second turn option only when supplied. A safe drop makes hold available again.',
  },
);

test(
  'No guesses across a clear, garbage, a Zone change or an empty forecast',
  () => {
    const a = start('O');
    a.grid[19].fill('#eee');
    a.grid[19][4] = null;
    a.grid[19][5] = null;
    for (const board of [a, { ...start(), stopAtLock: true }, { ...start(), next: [] }]) {
      const saved = structuredClone(board);
      expect(predict(board, [' ', 'ArrowRight'])).toEqual(saved);
      expect(board).toEqual(saved);
    }
  },
  { hint: 'Stop before changing the grid if the landing could bring an effect the server owns.' },
);

test(
  'The next piece must fit too',
  () => {
    const a = start('O');
    a.grid[1][3] = '#eee';
    expect(predict(a, [' ', 'ArrowRight'])).toEqual(a);
    expect(predict({ ...a, stopAtLock: true }, ['ArrowRight', ' ', 'ArrowRight']).piece.col).toBe(
      5,
    );
  },
  { hint: 'Compare the fresh spawn to the simulated grid. Keep moves before the uncertain lock.' },
);
