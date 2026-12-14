import { expect } from 'expect';
import * as subject from '../src/adaptive.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { GARBAGE } from '../src/counter.js';
const wall = (n, combo = 0, incoming = 0) => ({
  ...view([...Array(n - 1).fill('######....'), '#########.'], 'I', 'TLO', 'J', true),
  combo,
  incoming,
});
const start = { style: 'wide', why: 'wall', age: 2 };

test(
  'A guaranteed win outranks even an emergency',
  () => {
    const v = { ...view(['####..####', '####..####'], 'O'), incoming: 18 };
    expect(subject.adapt(v, offers(v), start)).toEqual({ style: 'perfect', why: 'clear', age: 1 });
  },
  { hint: 'Inspect the offers for immediate victories before reading pressure.' },
);

test(
  'Interrupt a young style for garbage, a full T spin, or a clearable wall',
  () => {
    const v = view(triple);
    expect(subject.adapt(v, offers(v), start)).toEqual({ style: 'master', why: 'spin', age: 1 });
    expect(subject.adapt({ ...v, incoming: 10 }, offers(v), start).why).toBe('pressure');
    const w = wall(9);
    expect(subject.adapt(w, offers(w), start)).toEqual({ style: 'wide', why: 'wall', age: 3 });
    const rubble = view(['#.########', '#########.'], 'J');
    rubble.grid[18][0] = GARBAGE;
    rubble.grid[19][0] = GARBAGE;
    expect(subject.adapt(rubble, [], start).style).toBe('counter');
  },
  {
    hint: 'Check the pressure signal before the spin. A recognisable wall can continue the previous style.',
  },
);

test(
  'Start a finish or cash in a quad before waiting',
  () => {
    const pair = view(['######....', '######....'], 'O', 'OI');
    expect(subject.adapt(pair, offers(pair), start)?.why).toBe('finish');
    const q = view(['#.........', ...Array(4).fill('######.###')], 'I');
    expect(subject.adapt(q, offers(q), start)).toEqual({ style: 'stacker', why: 'quad', age: 1 });
  },
  {
    hint: 'Three turns of a low-board finish and an existing quad are both immediate opportunities.',
  },
);

test(
  'Small changes respect the recorded age',
  () => {
    const v = view(['##........'], 'L');
    const old = JSON.stringify(start);
    expect(subject.adapt(v, [], start)).toEqual({ style: 'wide', why: 'stay', age: 3 });
    expect(JSON.stringify(start)).toBe(old);
    expect(subject.adapt(v, [], { ...start, age: 4 })).toEqual({
      style: 'speed',
      why: 'shaft',
      age: 1,
    });
    expect(subject.adapt(view(), []).why).toBe('start');
    expect(subject.adapt(view(['......#...']), []).why).toBe('open');
    expect(subject.adapt(view(['######....', '..........']), []).why).toBe('cover');
  },
  {
    hint: 'Age depends only on whether the style changed. Ignore the previous reason when comparing styles.',
  },
);
