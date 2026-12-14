import { expect } from 'expect';
import { runTrial } from '../src/trial.js';
import { rankMoves } from '../src/rank.js';
import { straightDrops } from '../src/straight.js';
import { playInputs, readTurn, seededGame } from '../src/turn.js';

const center = () => ({ moves: ['drop'] });
test(
  'a zero budget never calls the strategy',
  () => {
    expect(
      runTrial(5, 0, () => {
        throw Error('unexpected turn');
      }),
    ).toEqual({ seed: 5, placed: 0, lines: 0, end: 'limit' });
  },
  { hint: 'Check the budget before requesting the first move.' },
);

test(
  'every successful lock consumes exactly one turn from the seeded game',
  () => {
    const log = [];
    const result = runTrial(23, 6, (view) => {
      log.push([view.piece.type, view.next]);
      return center();
    });
    const engine = seededGame(23);
    const expected = [];
    for (let i = 0; i < 6; i++) {
      const view = readTurn(engine);
      expected.push([view.piece.type, view.next]);
      playInputs(engine, ['drop']);
    }
    expect(log).toEqual(expected);
    expect(result).toEqual({ seed: 23, placed: 6, lines: engine.lines, end: 'limit' });
  },
  { hint: 'Create one seeded game per trial, then read and play each turn on that game.' },
);

test(
  'an absent plan and a refused input have different stop reasons',
  () => {
    expect(runTrial(7, 6, () => null)).toEqual({ seed: 7, placed: 0, lines: 0, end: 'no-plan' });
    expect(runTrial(7, 6, () => ({ moves: ['left', 'teleport', 'drop'] })).end).toBe('invalid');
    expect(runTrial(7, 6, () => ({ moves: ['hold', 'hold', 'drop'] })).placed).toBe(0);
  },
  { hint: 'Count the lock only when playInputs succeeds.' },
);

test(
  'a top-out includes the last successful lock and stops before the next decision',
  () => {
    const engine = seededGame(42);
    let locks = 0;
    while (!engine.over) {
      playInputs(engine, ['drop']);
      locks++;
    }
    let calls = 0;
    expect(
      runTrial(42, locks, () => {
        calls++;
        return center();
      }),
    ).toEqual({ seed: 42, placed: locks, lines: engine.lines, end: 'top-out' });
    expect(calls).toBe(locks);
  },
  { hint: 'Inspect game.over immediately after a successful replay, even on the budget boundary.' },
);

test(
  'the policy sees two visible pieces and can only change its scratch view',
  () => {
    const calls = [];
    const report = runTrial(18, 3, (v) => {
      expect(v.next).toHaveLength(2);
      expect(v.random).toBeUndefined();
      expect(v.queue).toBeUndefined();
      calls.push(v.piece.type);
      v.grid[0].fill('scribble');
      v.next.length = 0;
      return center();
    });
    expect(calls).toHaveLength(3);
    expect(report).toEqual(runTrial(18, 3, center));
  },
  { hint: 'Pass readTurn(game) to decide. The game and its random source stay with the runner.' },
);

test(
  'a hold that spawns into the stack ends the trial without an extra lock',
  () => {
    let decisions = 0;
    const report = runTrial(40, 12, () => {
      decisions++;
      return { moves: decisions === 11 ? ['hold', 'drop'] : ['drop'] };
    });
    expect(decisions).toBe(11);
    expect(report).toEqual({ seed: 40, placed: 10, lines: 0, end: 'top-out' });
  },
  {
    hint: 'A refused path can leave game.over true if holding blocked the incoming spawn. Count only completed locks.',
  },
);

test(
  'the runner credits actual cleared rows across multiple bags',
  () => {
    const decide = (v) =>
      rankMoves(v.grid, straightDrops(v.grid, v.piece), {
        lines: 8,
        height: 0.5,
        holes: 6,
        bumpiness: 0.35,
      })[0];
    const real = seededGame(7);
    for (let i = 0; i < 16; i++) playInputs(real, decide(readTurn(real)).moves);
    expect(real.lines).toBeGreaterThan(0);
    expect(runTrial(7, 16, decide)).toEqual({ seed: 7, placed: 16, lines: real.lines, end: 'limit' });
  },
  { hint: 'Read the final line count from the settled engine, including the last landing.' },
);
