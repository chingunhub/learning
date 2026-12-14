import { expect } from 'expect';
import * as subject from '../src/budget.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { arrivals } from '../src/arrivals.js';
import { trace } from '../src/evidence.js';
import { landingKey } from '../cpu/straight.js';
const keys = (list) => list.map((m) => landingKey(m.piece) + '/' + m.spin).sort();

test(
  'Keep the distinct locks across an open board, a slot and an overhang',
  () => {
    for (const [rows, type] of [
      [[], 'I'],
      [[], 'O'],
      [double, 'T'],
      [mini, 'S'],
      [triple, 'T'],
    ]) {
      const v = view(rows, type),
        before = JSON.stringify(v);
      const moves = subject.skySearch(v.grid, v.piece);
      expect(keys(moves)).toEqual(keys(arrivals(v.grid, v.piece)));
      expect(JSON.stringify(v)).toBe(before);
    }
  },
  {
    hint: "Compare outcomes by cells and spin. Don't collapse all four-cell matches to their straight drop.",
  },
);

test(
  'A low search still plays from the real spawn',
  () => {
    const v = view(triple);
    const moves = subject.skySearch(v.grid, v.piece);
    const spin = moves.find((m) => m.spin === 'full');
    expect(spin?.moves.slice(0, 10)).toEqual(Array(10).fill('down'));
    for (const m of moves) {
      const lock = trace(v.grid, v.piece, m.moves);
      expect(lock?.spin).toBe(m.spin);
      expect(lock.piece).toEqual(m.piece);
    }
    const plain = subject.skySearch(boardFrom([]), createPiece('O'));
    expect(plain.some((m) => m.moves.length === 1)).toBe(true);
  },
  {
    hint: 'Prepend the skipped down inputs to a spin. If you replace a plain route, keep the version of the piece that goes with the new inputs.',
  },
);

test(
  'Leave an already falling piece and a high board to the original search',
  () => {
    for (const [rows, r] of [
      [mini, 15],
      [Array(17).fill('#.........'), 0],
    ]) {
      const v = view(rows);
      v.piece.row = r;
      expect(subject.skySearch(v.grid, v.piece)).toEqual(arrivals(v.grid, v.piece));
    }
  },
  {
    hint: 'Avoid relocating a piece already being played. Keep the old search above a high stack.',
  },
);

test(
  'Meter counts are local and the fallback still returns moves',
  () => {
    const v = view([], 'I');
    let calls = 0;
    const meter = subject.makeBudget(1, () => {
      calls++;
      return ['full'];
    });
    expect(meter.search(v.grid, v.piece)).toEqual(['full']);
    expect(meter.search(v.grid, v.piece).length).toBeGreaterThan(1);
    const snapshot = meter.report();
    expect(snapshot).toEqual({ used: 1, cheap: 1 });
    snapshot.used = 0;
    meter.search(v.grid, v.piece);
    expect(meter.report()).toEqual({ used: 1, cheap: 2 });
    expect(calls).toBe(1);
    expect(subject.makeBudget(0).report()).toEqual({ used: 0, cheap: 0 });
  },
  {
    hint: 'Capture counters in the factory, return a fresh object when reporting, and increment only the branch that runs.',
  },
);
