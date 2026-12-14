import { expect } from 'expect';
import * as subject from '../src/contest.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}

test(
  'Separate games start in the same place',
  () => {
    const a = subject.entrant('adaptive', 4);
    const b = subject.entrant('speed', 4);
    expect(a).toMatchObject({
      face: 'adaptive',
      out: false,
      placed: 0,
      tactic: null,
      last: null,
      bestCombo: 0,
      bestChain: 0,
      spins: 0,
      quads: 0,
      perfects: 0,
    });
    expect(a.game.queue).toEqual(b.game.queue);
    expect(a.game.random).not.toBe(b.game.random);
    const frozen = JSON.stringify(b.game);
    expect(subject.tick(a)).toBe(true);
    expect(JSON.stringify(b.game)).toBe(frozen);
  },
  { hint: 'Call seededGame inside entrant, one generator per run.' },
);

test(
  'The chooser sees a copy and the arena remembers its intent',
  () => {
    const run = subject.entrant('adaptive', 2);
    run.tactic = { style: 'master', age: 1 };
    run.game.backToBack = 3;
    const next = run.game.queue.slice(0, 6);
    const choice = { moves: ['drop'], intent: { style: 'counter', age: 1 } };
    let called = false;
    expect(
      subject.tick(run, (v, face) => {
        called = true;
        expect(v).toMatchObject({ next, placed: 0, chain: 3, combo: 0 });
        expect(face).toBe('adaptive');
        expect(v.tactic).toEqual(run.tactic);
        expect(v.tactic).not.toBe(run.tactic);
        v.next.length = 0;
        v.grid[0].fill('I');
        return choice;
      }),
    ).toBe(true);
    expect(called).toBe(true);
    expect(run).toMatchObject({ placed: 1, out: false, last: choice, tactic: choice.intent });
    expect(run.game.piece.type).toBe(next[0]);
  },
  {
    hint: 'Use readTurn, a fresh queue slice and a copy of the previous intent. Keep the new intent.',
  },
);

test(
  'Count the clear, then remember both records on the next turn',
  () => {
    const run = subject.entrant('stacker', 7);
    run.game.piece = createPiece('I');
    run.game.grid = boardFrom(Array(4).fill('#####.####'));
    run.game.combo = 3;
    run.game.backToBack = 5;
    run.game.spins = 1;
    expect(subject.tick(run, () => ({ moves: ['cw', 'drop'] }))).toBe(true);
    expect(run).toMatchObject({ bestCombo: 4, bestChain: 6, quads: 1, perfects: 1, spins: 0 });
    expect(subject.tick(run, () => ({ moves: ['drop'] }))).toBe(true);
    expect(run).toMatchObject({ bestCombo: 4, bestChain: 6, quads: 1, perfects: 1, spins: 0 });
  },
  { hint: 'An old spin must not count again. One new lock can be a quad and a perfect clear.' },
);

test(
  'A spin clear counts once and a refused command ends only this run',
  () => {
    const run = subject.entrant('master', 1);
    run.game.grid = boardFrom(triple);
    run.game.piece = createPiece('T');
    expect(subject.tick(run)).toBe(true);
    expect(run.spins).toBe(1);
    expect(subject.tick(run, () => ({ moves: ['jump', 'drop'] }))).toBe(false);
    expect(run.out).toBe(true);
    expect(run.placed).toBe(1);
    expect(
      subject.tick(run, () => {
        throw Error('out');
      }),
    ).toBe(false);
    const other = subject.entrant('wide', 1);
    expect(subject.tick(other, () => null)).toBe(false);
    expect(other.out).toBe(true);
  },
  { hint: "Compare before and after. Don't ask a player for another move after elimination." },
);

test(
  'Changing the ranking leaves seats and exact ties alone',
  () => {
    const entries = [
      [true, 900, 3, 18],
      [false, 30, 4, 2],
      [false, 30, 5, 0],
      [false, 90, 5, 1],
      [false, 30, 4, 2],
    ].map(([out, score, lines, spins], i) => ({ out, game: { score, lines }, spins, i }));
    const normal = subject.order(entries);
    expect(normal).not.toBe(entries);
    expect(normal.map((r) => r.i)).toEqual([3, 2, 1, 4, 0]);
    expect(subject.order(entries, 'spins').map((r) => r.i)).toEqual([1, 4, 3, 2, 0]);
    expect(entries.map((r) => r.i)).toEqual([0, 1, 2, 3, 4]);
  },
  { hint: 'Sort a shallow copy. Finish the comparison with score and then lines.' },
);
