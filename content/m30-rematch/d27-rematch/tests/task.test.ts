import { expect } from 'expect';
import * as subject from '../src/evidenceRun.js';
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
import { readTurn } from '../cpu/turn.js';

test(
  'A pair is fair and independent',
  () => {
    const [a, b] = subject.pair('master', 4);
    expect(a).toMatchObject({ face: 'master', full: 0, doubles: 0, triples: 0, placed: 0 });
    expect(a.game.queue).toEqual(b.game.queue);
    expect(a.game.piece).toEqual(b.game.piece);
    expect(a.game.grid[0]).not.toBe(b.game.grid[0]);
    expect(a.game.random).not.toBe(b.game.random);
    expect(subject.pair('perfect', 101)[0].face).toBe('perfect');
  },
  {
    hint: "Create each entrant separately. Reusing an object's random function couples the games.",
  },
);

test(
  'Record the real landing with its starting position',
  () => {
    const [a] = subject.pair('stacker', 101);
    const before = readTurn(a.game);
    const decision = { moves: ['cw', 'left', 'drop'], reason: 'triple' };
    const m = subject.sample(a, () => decision);
    expect(m).toMatchObject({ before, moves: decision.moves, cleared: 0, spin: 'none' });
    expect(m.moves).not.toBe(decision.moves);
    expect(a.full + a.triples).toBe(0);
    expect(a.placed).toBe(1);
  },
  {
    hint: 'Trust the trace over the name of an intention. Save independent inputs and the board before tick.',
  },
);

test(
  'A T from hold can really spin under the roof',
  () => {
    for (const [lines, count] of [
      [triple, 3],
      [double, 2],
    ]) {
      const [run] = subject.pair('master', 4);
      const v = view(lines, 'J', 'ILZOS', 'T', true);
      Object.assign(run.game, { grid: v.grid, piece: v.piece, hold: 'T', canHold: true });
      const m = legal(v).find(
        (o) => o.cleared === count && o.spin === 'full' && o.piece.type === 'T',
      );
      const record = subject.sample(run, () => ({ ...m, reason: 'build' }));
      expect(record).toMatchObject({ spin: 'full', cleared: count });
      expect(run).toMatchObject({
        full: 1,
        triples: Number(count === 3),
        doubles: Number(count === 2),
      });
    }
  },
  {
    hint: 'Trace the piece that actually spawned after hold. Remove the hold command from the inputs sent to trace.',
  },
);

test(
  'A refused turn supplies no sample',
  () => {
    const [a] = subject.pair('perfect', 4);
    expect(subject.sample(a, () => null)).toBeNull();
    expect(a.out).toBe(true);
    expect(
      subject.sample(a, () => {
        throw Error('already out');
      }),
    ).toBeNull();
    expect(a.placed).toBe(0);
  },
  {
    hint: 'Stop when tick refuses the move. Never ask an eliminated entrant for another decision.',
  },
);

test(
  'The lead in seeds differs from the lead in total',
  () => {
    const p = [
      [0, 1],
      [0, 1],
      [1, 1],
      [8, 0],
    ].map((row) => row.map((n) => ({ doubles: n, bestCombo: 1 })));
    expect(subject.compare(p, 'doubles')).toEqual({
      wins: 2,
      losses: 1,
      draws: 1,
      before: 9,
      after: 3,
    });
    expect(subject.compare(p, 'bestCombo')).toEqual({
      wins: 0,
      losses: 0,
      draws: 4,
      before: 4,
      after: 4,
    });
    expect(subject.compare([], 'full')).toEqual({
      wins: 0,
      losses: 0,
      draws: 0,
      before: 0,
      after: 0,
    });
  },
  {
    hint: 'Compare the second entrant to the first within each pair, then add to the independent totals.',
  },
);
