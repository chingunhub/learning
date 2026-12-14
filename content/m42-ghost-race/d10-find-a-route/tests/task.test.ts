import { expect } from 'expect';

import { poseKey, routes } from '../src/routes.js';

import { makeWorld } from '../src/rules.js';
import { drive } from '../src/drive.js';
import { landingKey } from '../cpu/straight.js';
const blank = '..........';
const spin = {
  goal: 'spin',
  queue: 'T',
  rows: [...Array(5).fill(blank), '...#......', '###...####', '####.#####'],
};
const field = (puzzle) => makeWorld({ seed: 1, puzzle });

test(
  'Record the cause of a pose without storing its path',
  () => {
    const base = { piece: { row: 17, col: 4, rotation: 2 }, turned: true, kicked: false, path: 'CSC' };
    const unique = [
      base,
      { ...base, kicked: true },
      { ...base, turned: false },
      ...['row', 'col', 'rotation'].map((k) => ({ ...base, piece: { ...base.piece, [k]: 1 } })),
    ];
    expect(new Set(unique.map(poseKey)).size).toBe(6);
    expect(typeof poseKey(base)).toBe('string');
    expect(poseKey(base)).toBe(poseKey({ ...base, path: 'RLL' }));
  },
  { hint: 'A kick and a turn can change how the exact same cells score.' },
);

test(
  'Nine positions for a square, and none for a blocked start',
  () => {
    const grid = field(null).game.grid;
    expect(routes(grid, 'O').length).toBe(9);
    expect(routes(grid, 'T').length).toBe(34);
    grid[0][4] = 'rock';
    expect(routes(grid, 'O')).toEqual([]);
  },
  { hint: 'Enqueue only valid new poses. Keep one arrival per landing id.' },
);

test(
  'A resting T can still turn under a roof',
  () => {
    const grid = field(spin).game.grid;
    const choices = routes(grid, 'T');
    expect(new Set(choices.map((c) => c.id)).size).toBe(choices.length);
    expect(choices.find((c) => c.note.spin === 'full' && c.note.rows === 2)?.path).toBe('CSCX');
  },
  { hint: 'Keep exploring neighbours at rest. INPUTS order decides which path is discovered first.' },
);

test(
  'Every returned route actually plays to its claimed result',
  () => {
    const grid = field(spin).game.grid,
      before = structuredClone(grid);
    const choices = routes(grid, 'T');
    expect(choices.length).toBe(38);
    for (const choice of choices) {
      const w = field(spin);
      for (const k of choice.path) drive(w, k);
      expect(w.locks).toBe(1);
      expect(w.game.grid).toEqual(choice.after);
      const { type, spin: kind, perfect, rows } = w.last;
      expect({ type, spin: kind, perfect, rows }).toEqual(choice.note);
      expect(landingKey(w.last) + ':' + kind).toBe(choice.id);
    }
    expect(grid).toEqual(before);
  },
  {
    hint: 'Use landing to obtain the same grid and spin evidence as the game. Never paint on the input board.',
  },
);
