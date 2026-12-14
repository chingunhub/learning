import { expect } from 'expect';
import * as subject from '../src/chase.js';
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
import { rootState, children, options } from '../src/future.js';
import { trace } from '../src/evidence.js';
const state = ({ rows, index, hold }) => ({ rows, index, hold });

test(
  'A real path earns the spin while an open lip proves nothing',
  () => {
    for (const [lines, size] of [
      [triple, 3],
      [double, 2],
    ]) {
      const v = view(lines);
      const m = subject.prove(pack(v.grid), 20, size);
      expect(m).toMatchObject({ spin: 'full', cleared: size });
      expect(trace(v.grid, v.piece, m.moves)?.spin).toBe('full');
    }
    expect(subject.prove(pack(lip().grid), 20, 2)).toBeUndefined();
  },
  {
    hint: 'Bottom row is at the end of the grid. Search the unheld T and filter by both spin and size.',
  },
);

test(
  'One build turn can supply a missing overhang',
  () => {
    const v = lip(),
      roots = legal(v);
    const plan = subject.chase(v, roots, 2, 1);
    expect(plan).toMatchObject({ depth: 1, reason: 'double', cleared: 0 });
    expect(plan.path).toHaveLength(1);
    expect(plan.path[0]).toMatchObject(rootState(v, plan));
    expect(subject.prove(plan.path[0].rows, 20, 2)?.spin).toBe('full');
  },
  { hint: 'Prove the result of the first placement even if there is no time to expand.' },
);

test(
  'Every link in a five-move approach is playable',
  () => {
    const v = five(),
      roots = legal(v),
      before = structuredClone(v);
    const plan = subject.chase(v, roots, 3);
    expect(plan).toMatchObject({ depth: 5, reason: 'triple', cleared: 0 });
    expect(plan.path).toHaveLength(5);
    expect(roots.some((m) => m.moves.join(',') === plan.moves.join(','))).toBe(true);
    expect(state(plan.path[0])).toEqual(rootState(v, plan));
    for (let i = 1; i < 5; i++) {
      const valid = children(plan.path[i - 1], v.next, 15)
        .filter((m) => !m.cleared)
        .map(state);
      expect(valid).toContainEqual(state(plan.path[i]));
    }
    const end = plan.path.at(-1);
    expect(options(end, v.next).some((b) => b.type === 'T')).toBe(true);
    expect(subject.prove(end.rows, 20, 3)?.stats.holes).toBeLessThanOrEqual(2);
    expect(v).toEqual(before);
  },
  {
    hint: 'Keep the first offer across the whole beam. Follow parent links back from a real finish.',
  },
);

test(
  'Depth and width both limit the proof',
  () => {
    const v = five(),
      roots = legal(v);
    expect(subject.chase(v, roots, 3, 4, 14)).toBeNull();
    expect(subject.chase(v, roots, 3, 5, 1)).toBeNull();
    expect(subject.chase(v, [], 2)).toBeNull();
  },
  {
    hint: 'Rank parents before expanding them. Count only distinct parent states against the width.',
  },
);

test(
  "A delayed or missing T can't appear on demand",
  () => {
    for (const next of ['IJO', 'IJOT', '']) {
      const v = { ...lip(), next: [...next], hold: 'O' };
      expect(subject.chase(v, legal(v), 2, 1)).toBeNull();
    }
    const v = { ...lip(), next: ['I', 'T'], hold: null };
    expect(subject.chase(v, legal(v), 2, 1)?.reason).toBe('double');
  },
  {
    hint: 'When hold is empty, consuming two previews on the final turn is legal. Use options to confirm.',
  },
);
