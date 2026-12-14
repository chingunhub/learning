import { expect } from 'expect';
import * as subject from '../src/speed.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
const shoulder = ['#####...##', '######.###'];

test(
  'Do not penalise the intentional shaft',
  () => {
    const heights = [4, 4, 4, 4, 4, 4, 0, 4, 4, 4];
    const move = { stats: { heights, holes: 0 }, cleared: 0, moves: ['left', 'drop'] };
    expect(subject.shaftValue(move)).toBeCloseTo(3.6);
    heights[6] = 1;
    expect(subject.shaftValue(move)).toBeCloseTo(-3.4);
    heights[7] = 2;
    expect(subject.shaftValue(move)).toBeCloseTo(-13.4);
  },
  {
    hint: 'Remove the shaft before summing the eight remaining differences. The right bank now touches the left in this list.',
  },
);

test(
  'A held T can interrupt the stack for a spin',
  () => {
    const v = view(['.....#....', ...shoulder], 'O', 'IJS', 'T', true);
    const choice = subject.speed(v, offers(v));
    expect(choice).toMatchObject({
      reason: 'spin',
      spin: 'full',
      cleared: 2,
      piece: { type: 'T' },
    });
    expect(choice.moves[0]).toBe('hold');
  },
  {
    hint: 'Include all roots, even a T from hold. Recognise a full spin before charging for route length.',
  },
);

test(
  'Borrow a real setup without borrowing the fallback',
  () => {
    const v = view(shoulder, 'L', 'TJO');
    expect(subject.speed(v, offers(v))).toMatchObject({
      reason: 'setup',
      reply: { cleared: 2, spin: 'full' },
    });
    expect(subject.speed(v, offers(v), 0)?.reason).toBe('build');
    const blank = view([], 'J', 'TL');
    const m = subject.speed(blank, offers(blank));
    expect(m.reason).toBe('build');
    expect(m.stats.heights[6]).toBe(0);
  },
  { hint: 'A returned move only proves a setup when it carries a reply.' },
);

test(
  'Take a quad, recognise danger and never miss an immediate empty board',
  () => {
    const v = view(['##........', ...Array(4).fill('######.###')], 'I', 'ZL');
    const list = offers(v);
    expect(subject.speed(v, list)).toMatchObject({ reason: 'quad', cleared: 4 });
    expect(subject.speed({ ...v, incoming: 5 }, list).reason).toBe('escape');
    const win = { ...view(['####..####', '####..####'], 'O'), incoming: 9 };
    expect(subject.speed(win, offers(win)).reason).toBe('clear');
    expect(subject.speed(v, [])).toBeNull();
  },
  {
    hint: 'Check for a perfect clear before an emergency. Handle ordinary quads after the spin check.',
  },
);
