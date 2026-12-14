import { expect } from 'expect';
import * as subject from '../src/box.js';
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
import { children } from '../src/future.js';
import { candidates, project } from '../src/packing.js';
const state = ({ rows, index, hold }) => ({ rows, index, hold });

test(
  'An immediate clear needs no expansions',
  () => {
    const v = view(['########..', '########..'], 'O');
    const m = subject.box(v, legal(v), 0);
    expect(m).toMatchObject({ reason: 'solve', work: 0, perfect: true });
    expect(m.path).toHaveLength(1);
    expect(m.path[0].rows).toEqual([]);
  },
  { hint: 'Test height zero before the budget limit.' },
);

test(
  'Two squares need just one question after the first move',
  () => {
    const v = twin();
    const m = subject.box(v, legal(v), 1);
    expect(m.reason).toBe('solve');
    expect(m.work).toBe(1);
    expect(m.path.map((s) => s.rows)).toEqual([pack(m.grid), []]);
  },
  { hint: "Don't spend expansion budget on the legal offers or an empty leaf." },
);

test(
  'A seven-piece finish has six legal links',
  () => {
    const v = seven(),
      before = structuredClone(v),
      roots = legal(v);
    const m = subject.box(v, roots);
    expect(m.reason).toBe('solve');
    expect(m.path).toHaveLength(7);
    expect(m.work).toBeGreaterThan(0);
    expect(m.work).toBeLessThanOrEqual(1400);
    let h = 4 - m.cleared;
    expect(m.path[0].rows).toEqual(pack(m.grid));
    for (let j = 1; j < m.path.length; j++) {
      const choices = children(m.path[j - 1], v.next, h);
      const found = choices.find(
        (c) => JSON.stringify(state(c)) === JSON.stringify(state(m.path[j])),
      );
      expect(found).toBeDefined();
      h -= found.cleared;
    }
    expect(h).toBe(0);
    expect(v).toEqual(before);
  },
  {
    hint: 'Use a shared budget, a key with all state fields and the packing order. Keep the path only on success.',
  },
);

test(
  'The fallback makes no proof claim',
  () => {
    const v = seven(),
      roots = legal(v);
    const m = subject.box(v, roots, 8);
    expect(m.reason).toBe('pack');
    expect(m.work).toBe(8);
    expect(m).not.toHaveProperty('path');
    expect(m.moves).toEqual(project(candidates(v, roots, 4), v.next).moves);
  },
  {
    hint: 'Work is the number actually expanded. A projection can still help after the search stops.',
  },
);

test(
  'Missing previews and tall stacks never manufacture proof',
  () => {
    const v = seven();
    v.next = [];
    const result = subject.box(v, legal(v));
    expect(result?.reason).not.toBe('solve');
    expect(subject.box(twin(), [])).toBeNull();
    const tall = view(Array(5).fill('######.###'), 'I', 'OJL');
    expect(subject.box(tall, legal(tall))).toBeNull();
  },
  { hint: 'Keep the seven-turn, preview and height limits separate.' },
);
