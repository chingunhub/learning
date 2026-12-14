import { expect } from 'expect';
import * as subject from '../src/pocket.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { skySearch } from '../src/budget.js';
import { pack } from '../src/patterns.js';
const twin = () => view(['######....', '######....'], 'O', 'OJL');
const seven = () =>
  view(['.....##...', '....###...', '...####...', '....###...'], 'J', 'OLOLZT', 'I', true);
const five = () => view(['#.........', '##......##', '######.###'], 'Z', 'TLJITS', 'S', true);
const lip = () => view(['###...####', '####.#####'], 'Z', 'TILOSJ');
const legal = (v) => offers(v, skySearch);
const inspect = (lines, size) => subject.pocket(pack(boardFrom(lines)), size);

test(
  'A left pocket and its mirror have the same quality',
  () => {
    expect(inspect(triple, 3)).toEqual({
      base: 0,
      x: 4,
      side: -1,
      quality: 7,
      missing: 0,
      ready: true,
    });
    expect(
      inspect(
        triple.map((s) => [...s].reverse().join('')),
        3,
      ),
    ).toEqual({ base: 0, x: 5, side: 1, quality: 7, missing: 0, ready: true });
  },
  { hint: 'The centre has room for three cells. The middle opening reveals the side.' },
);

test(
  'A double can sit on top of an old row',
  () => {
    expect(inspect([...double, '###.######'], 2)).toEqual({
      base: 1,
      x: 4,
      side: -1,
      quality: 7,
      missing: 0,
      ready: true,
    });
    expect(subject.pocket(pack(lip().grid), 2)).toEqual({
      base: 0,
      x: 4,
      side: -1,
      quality: 3,
      missing: 0,
      ready: false,
    });
  },
  { hint: 'Measure from below and leave the three middle spaces free.' },
);

test(
  'The entry can be blocked even when the shape looks right',
  () => {
    const block = (r, x) =>
      triple.map((s, i) => (i === r ? s.slice(0, x) + '#' + s.slice(x + 1) : s));
    for (const [r, x] of [
      [1, 2],
      [1, 4],
      [0, 3],
      [2, 4],
    ]) {
      expect(inspect(block(r, x), 3)?.quality ?? -99).toBeLessThan(7);
    }
    const covered = [double[0], double[1], '####.####.'];
    expect(inspect(covered, 2)?.base).not.toBe(0);
  },
  { hint: 'Check the outer ledge, the high shaft and holes far from the T.' },
);

test(
  'Partly built entries are useful too',
  () => {
    const masks = pack(five().grid),
      old = masks.slice();
    expect(subject.pocket(masks, 3)).toEqual({
      base: 0,
      x: 6,
      side: -1,
      quality: -12,
      missing: 12,
      ready: false,
    });
    expect(subject.pocket(masks, 2)?.missing).toBe(3);
    expect(masks).toEqual(old);
    expect(subject.pocket([], 3)).toBeNull();
  },
  { hint: "Keep negative quality when it's the best available. Start best at null." },
);

test(
  'The scan is bounded even on a tall stack',
  () => {
    const tall = [...pack(boardFrom(triple)), ...Array(6).fill(1)];
    expect(subject.pocket(tall, 3)?.base).toBeGreaterThanOrEqual(5);
  },
  { hint: 'Only visit the highest six bases.' },
);
