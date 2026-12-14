import { expect } from 'expect';
import * as subject from '../src/packing.js';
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

test(
  'Masks count cells independently of their positions',
  () => {
    for (let n = 0; n < 1024; n++) {
      expect(subject.weight(n)).toBe([...n.toString(2)].filter((x) => x === '1').length);
    }
  },
  { hint: 'Count how often the lowest set bit can be removed.' },
);

test(
  'A corner, an island and an unfinished wall',
  () => {
    expect(subject.shape([3, 3], 2, null)).toBe(11);
    expect(subject.shape([12, 12], 2, null)).toBe(-2);
    expect(subject.shape([1, 1], 4, 'I')).toBe(0);
    expect(subject.shape([768, 768], 2, null)).toBe(11);
  },
  { hint: 'Edges stop at the first non-solid column. Count only changes between neighbours.' },
);

test(
  'A single roof can hide several holes',
  () => {
    expect(subject.shape([1, 3, 7, 15], 4, null)).toBe(-133);
    expect(subject.shape([15, 3], 2, 'I')).toBe(10);
    expect(subject.shape([], 2, null)).toBe(0);
    expect(subject.shape([], 0, null)).toBe(200);
  },
  { hint: 'Walk from height minus one down to zero. Count every covered gap.' },
);

test(
  'Filter by the remaining height and preserve original offers',
  () => {
    const v = twin(),
      roots = legal(v),
      copy = structuredClone(roots);
    const list = subject.candidates(v, roots, 2);
    expect(list).toHaveLength(3);
    expect(list[0].value).toBe(47);
    for (const item of list) {
      expect(roots.includes(item.move)).toBe(true);
      expect(item.left).toBe(2 - item.move.cleared);
      expect(item.state.rows).toEqual(pack(item.move.grid));
    }
    expect(roots).toEqual(copy);
  },
  { hint: 'The box shrinks after a clear. Keep move as a reference to the original offer.' },
);

test(
  'The projected move differs from the greedy favourite',
  () => {
    const v = five(),
      list = subject.candidates(v, legal(v), 4);
    const player = subject.project(list, v.next, 10);
    expect(player.moves).toEqual(['hold', 'cw', 'right', 'drop']);
    expect(player).not.toBe(list[0].move);
    expect(subject.project(list, [], 10)).toBe(list[0].move);
    expect(subject.project([], v.next)).toBeUndefined();
  },
  {
    hint: 'Carry the original move through each expansion. Rank fresh children and stop when there are none.',
  },
);

test(
  'Duplicate parents cannot take another slot',
  () => {
    const v = five(),
      list = subject.candidates(v, legal(v), 4);
    const expanded = [...Array(40).fill(list[0]), ...list];
    const copy = structuredClone(v.next);
    expect(subject.project(expanded, v.next, 10)).toBe(subject.project(list, v.next, 10));
    expect(v.next).toEqual(copy);
  },
  { hint: 'Count distinct parents. Slicing a list before removing duplicates wastes the budget.' },
);
