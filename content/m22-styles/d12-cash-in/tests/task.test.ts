import { expect } from 'expect';
import * as subject from '../src/wide.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { lanes } from '../src/lanes.js';
import { seededGame, playInputs, readTurn } from '../cpu/turn.js';
const wall = (n, combo = 0, incoming = 0) => ({
  ...view([...Array(n - 1).fill('######....'), '#########.'], 'I', 'TLO', 'J', true),
  combo,
  incoming,
});

test(
  'Eleven ready rows can wait for twelve',
  () => {
    const v = wall(11);
    const options = offers(v);
    const old = JSON.stringify(options);
    const a = subject.wide(v, options);
    const b = subject.wide(v, options, 11);
    expect(a).toMatchObject({ reason: 'build', cleared: 0 });
    expect(b).toMatchObject({ reason: 'combo', cleared: 1 });
    expect(lanes(b.grid).residue).toBe(3);
    expect(JSON.stringify(options)).toBe(old);
  },
  { hint: 'Use the ready count on the current board. The default target is twelve.' },
);

test(
  'Keep spending during a combo and respond to incoming lines',
  () => {
    const v = wall(6, 3),
      danger = wall(11, 0, 5);
    expect(subject.wide(v, offers(v))?.reason).toBe('combo');
    const rescue = subject.wide(danger, offers(danger));
    expect(rescue?.reason).toBe('escape');
    expect(rescue.cleared).toBeGreaterThan(0);
    expect(subject.wide(v, [])).toBeNull();
  },
  { hint: 'A nonzero combo overrides the target. Danger includes pending lines.' },
);

test(
  'The second reply is worth inspecting',
  () => {
    const v = wall(12);
    const choice = subject.wide(v, offers(v));
    const first = subject.continuation(choice, 1);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThanOrEqual(4);
    expect(subject.continuation(choice, 2)).toBeGreaterThanOrEqual(first + 6);
    expect(subject.continuation({ after: null })).toBe(0);
  },
  { hint: 'Find good moves by checking both the row count and the resulting lane.' },
);

test(
  "Don't throw away a perfect clear",
  () => {
    const start = view(['####..####', '####..####'], 'O', 'JT');
    expect(subject.wide(start, offers(start))).toMatchObject({ perfect: true, reason: 'clear' });
  },
  { hint: 'An immediate victory comes before measuring the wall.' },
);

test(
  'Play a real seeded build and maintain a long streak',
  () => {
    const g = seededGame(1);
    let longest = 0,
      ready = 0;
    for (let i = 0; i < 36 && !g.over; i++) {
      const v = { ...readTurn(g), next: g.queue.slice(0, 6), combo: g.combo };
      const m = subject.wide(v, offers(v));
      expect(playInputs(g, m.moves)).toBe(true);
      ready = Math.max(ready, lanes(g.grid).ready);
      longest = Math.max(longest, g.combo);
    }
    expect(ready).toBeGreaterThanOrEqual(10);
    expect(longest).toBeGreaterThanOrEqual(8);
  },
  {
    hint: 'Use the six best builders and look one move ahead. During the combo, compare the next two opportunities.',
  },
);
