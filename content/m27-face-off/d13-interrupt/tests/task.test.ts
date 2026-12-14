import { expect } from 'expect';
import * as subject from '../src/tactics.js';
import { seededGame } from '../cpu/turn.js';
import { createPiece } from '../engine/pieces.js';
import { createGrid } from '../engine/grid.js';
import { boardFrom } from '../cpu/scenarios.js';
import { GARBAGE } from '../rivals/counter.js';
const shot = (rows = 0, extra = {}) => ({
  rows,
  spin: 'none',
  type: 'I',
  chain: 0,
  combo: rows ? 1 : 0,
  perfect: false,
  broke: 0,
  lost: 0,
  points: 0,
  cells: [],
  ...extra,
});

import { roster } from '../src/roster.js';
import { scene } from '../src/choices.js';
import { snapshot } from '../src/snapshot.js';
import { act, command } from '../src/field.js';
function setup(pos) {
  const seat = roster([{ id: 'A', face: 'wide' }], 4).seats[0];
  scene(seat, pos);
  return seat;
}
const offer = (n, holes = 0, peak = 4, changes = {}) => ({
  piece: { type: 'L' },
  moves: ['drop'],
  spin: 'none',
  cleared: n,
  stats: { holes, height: 12, heights: [peak, 2], bumpiness: 1 },
  ...changes,
});

test(
  "4-Wide borrows a legal triple when its own streak hasn't started",
  () => {
    const s = setup('Hidden triple');
    const plan = subject.coach(snapshot(s), 'wide');
    expect(plan.reason).toBe('borrow');
    for (const key of plan.moves.slice(0, -1)) expect(command(s.game, key)).toBe(true);
    expect(act(s.game, ' ')).toMatchObject({ type: 'T', spin: 'full', rows: 3 });
  },
  { hint: 'Pass consider to choose. Inspect the T in hold as well as the active piece.' },
);

test(
  'A perfect clear takes precedence and safe plans stay intact',
  () => {
    const pick = offer(0);
    const spin = offer(3, 0, 4, { spin: 'full', piece: { type: 'T' }, difficult: true });
    const pc = offer(1, 0, 0, { perfect: true });
    expect(subject.consider({ combo: 0 }, 'wide', [spin, pc], pick)).toMatchObject({
      reason: 'empty',
      perfect: true,
    });
    expect(subject.consider({ combo: 1 }, 'wide', [spin], pick)).toEqual(pick);
    expect(subject.consider({ combo: 0 }, 'master', [spin], pc)).toEqual(pc);
  },
  {
    hint: "Take the free finish before looking at style. Don't spend an existing combo just to borrow a spin.",
  },
);

test(
  'Protect a chain only if the alternative is affordable',
  () => {
    const v = { chain: 5, combo: 4, room: 4, bank: 14 };
    const pick = offer(1);
    const good = offer(4, 1, 5, { difficult: true });
    const holes = offer(4, 2, 4, { difficult: true });
    const peak = offer(4, 0, 6, { difficult: true });
    expect(subject.consider(v, 'speed', [holes, peak, good], pick)).toMatchObject({
      reason: 'protect',
      stats: { holes: 1 },
    });
    expect(subject.consider(v, 'master', [holes, peak], pick)).toEqual({
      moves: ['release'],
      reason: 'make room',
    });
    expect(subject.consider({ ...v, room: 6 }, 'master', [holes], pick)).toEqual(pick);
    expect(subject.consider({ ...v, chain: 0 }, 'speed', [pick], offer(0)).reason).toBe('protect');
  },
  {
    hint: "Check both limits relative to the original landing. An ordinary single can't protect an existing B2B.",
  },
);

test(
  'Activate at pressure boundaries, not again while running',
  () => {
    const v = snapshot(setup('Opening'));
    for (const patch of [{ charge: 6, incoming: 4 }, { charge: 6, room: 5 }, { charge: 18 }]) {
      const plan = subject.coach({ ...v, ...patch }, 'stacker', { searches: 0 });
      expect(plan.moves[0]).toBe('activate');
      expect(plan.moves.at(-1)).toBe('drop');
      expect(plan.work.used).toBe(0);
    }
    expect(subject.coach({ ...v, charge: 5, room: 1 }, 'stacker').moves[0]).not.toBe('activate');
    expect(subject.coach({ ...v, charge: 20, active: true }, 'stacker').moves[0]).not.toBe(
      'activate',
    );
  },
  { hint: "Both affordability and the reason to act are needed. Preserve the caller's budget." },
);

test(
  'A blocked search can trade its bank for another decision',
  () => {
    const v = {
      ...snapshot(setup('Opening')),
      grid: Array.from({ length: 20 }, () => Array(10).fill('#fff')),
    };
    expect(subject.coach(v, 'master')).toBeNull();
    expect(subject.coach({ ...v, active: true, bank: 4 }, 'master')).toEqual({
      moves: ['release'],
      reason: 'escape',
      style: 'master',
    });
  },
  { hint: 'A missing plan has a special escape only if a bank can be released.' },
);
