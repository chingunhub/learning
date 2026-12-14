import { expect } from 'expect';
import * as subject from '../src/counter.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { masterValue } from '../src/master.js';
function rubble(rows) {
  return boardFrom(rows).map((row) => row.map((c) => (c ? subject.GARBAGE : null)));
}

test(
  'Count dirty rows and cover above the first gap, including column zero',
  () => {
    const grid = rubble(['.#########', '###.######', '####.#####']);
    grid[10][0] = 'red';
    grid[15][0] = 'blue';
    grid[9][3] = 'blue';
    const before = JSON.stringify(grid);
    expect(subject.inspect(grid)).toEqual({ depth: 3, target: 0, cover: 2 });
    expect(JSON.stringify(grid)).toBe(before);
  },
  { hint: 'Remember the first gap but continue counting rows below it. Zero is a column.' },
);

test(
  'Ordinary cells and closed garbage rows have no open target',
  () => {
    expect(subject.inspect(boardFrom(double))).toEqual({ depth: 0, target: null, cover: 0 });
    expect(subject.inspect(rubble(['##########']))).toEqual({ depth: 1, target: null, cover: 0 });
  },
  { hint: "A full row has no null to aim at. Don't turn index −1 into a target." },
);

test(
  'Use hold to remove three and find the different gap underneath',
  () => {
    const grid = rubble(['####.#####', '####.#####', '####.#####', '##.#######']);
    const v = { ...view([], 'J', 'TO', 'I', true), grid, incoming: 3 };
    const best = subject.counter(v, offers(v));
    expect(best).toMatchObject({ removed: 3, reason: 'dig', piece: { type: 'I' } });
    expect(best.moves[0]).toBe('hold');
    expect(subject.inspect(best.grid).target).toBe(2);
    expect(best.value).toBeCloseTo(masterValue(best) + 3 * 24 + 3 * 9);
  },
  { hint: 'The bonus for digging and the bonus for cancelling an incoming row can both apply.' },
);

test(
  'Price the future peak without changing the incoming number',
  () => {
    const grid = rubble(['.#########']);
    grid[10][0] = 'pink';
    const v = { ...view([], 'T', 'IL'), grid, incoming: 6, chain: 2 };
    const move = offers(v).find((m) => m.cleared === 0 && m.stats.heights[0] === 10);
    const best = subject.counter(v, [move]);
    const cover = subject.inspect(move.grid).cover;
    const over = Math.max(0, Math.max(...move.stats.heights) + 6 - 14);
    expect(best.reason).toBe('uncover');
    expect(best.value).toBeCloseTo(masterValue(move, 2) - 6 * cover - 2 * over ** 2);
    expect(v.incoming).toBe(6);
    expect(subject.counter(v, [])).toBeNull();
  },
  {
    hint: "Use the height after placement. Pressure predicts the rise, it doesn't spend an actual attack.",
  },
);
