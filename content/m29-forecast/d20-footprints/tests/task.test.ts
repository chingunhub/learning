import { expect } from 'expect';
import * as subject from '../src/patterns.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { straightDrops } from '../cpu/straight.js';
import { simulateDrop } from '../cpu/simulate.js';
import { TYPES } from '../engine/random.js';

test(
  'Bit zero is on the left and the floor comes first',
  () => {
    const grid = boardFrom(['.#........', '..........', '#........#']);
    expect(subject.pack(grid)).toEqual([513, 0, 2]);
    expect(subject.pack(boardFrom([]))).toEqual([]);
    expect(grid).toHaveLength(20);
  },
  { hint: 'Reverse the new mask array before trimming its last zero.' },
);

test(
  'Rotate and translate without counting symmetry twice',
  () => {
    const counts = { I: 17, O: 9, T: 34, S: 17, Z: 17, J: 34, L: 34 };
    for (const type of TYPES) {
      const p = subject.patterns(type);
      expect(p.length).toBe(counts[type]);
      expect(new Set(p.map((a) => a.join(','))).size).toBe(p.length);
    }
    expect(subject.patterns('O')[8]).toEqual([768, 768]);
    expect(subject.patterns('T').slice(0, 2)).toEqual([
      [7, 2],
      [14, 4],
    ]);
    expect(subject.patterns('I').slice(6, 8)).toEqual([[960], [1, 1, 1, 1]]);
  },
  {
    hint: 'All orientations share one collection. Deduplicate the whole silhouette, not its individual rows.',
  },
);

test(
  'Masks meet at the first contact, never through a lip',
  () => {
    const rows = [3, 4],
      pose = [3, 3];
    expect(subject.drop(rows, pose)).toEqual({ rows: [3, 7, 3], cleared: 0 });
    expect(subject.drop([0, 3], pose)).toEqual({ rows: [0, 3, 3, 3], cleared: 0 });
    expect(rows).toEqual([3, 4]);
    expect(pose).toEqual([3, 3]);
  },
  {
    hint: "Try from above. A shape cannot slip through another row just because there's space underneath.",
  },
);

test(
  'The ceiling is checked before a multi-line clear',
  () => {
    expect(subject.drop([255, 255], [768, 768], 2)).toEqual({ rows: [], cleared: 2 });
    expect(subject.drop([255], [768, 768], 1)).toBeNull();
    expect(subject.drop([63], [960], 1)).toEqual({ rows: [], cleared: 1 });
  },
  { hint: 'Check bottom plus silhouette height before removing any full masks.' },
);

test(
  'Forecasts match ordinary straight-drop boards',
  () => {
    const grid = boardFrom(['#.....#...', '###..###..', '####.####.']);
    for (const type of TYPES) {
      const compact = subject
        .patterns(type)
        .map((p) => subject.drop(subject.pack(grid), p).rows.join('/'))
        .sort();
      const real = straightDrops(grid, createPiece(type))
        .map((m) => subject.pack(simulateDrop(grid, m.piece).grid).join('/'))
        .sort();
      expect(compact).toEqual(real);
    }
  },
  {
    hint: 'A compact landing on this low board must agree with the earlier engine. Check vertical padding and row order.',
  },
);
