import { expect } from 'expect';

import { drive } from '../src/drive.js';

import { makeWorld, STEP } from '../src/rules.js';
import { dropDistance } from '../engine/collision.js';
const blank = '..........';
const perfect = { goal: 'perfect', queue: 'I', rows: [...Array(7).fill(blank), '###....###'] };
const spin = {
  goal: 'spin',
  queue: 'T',
  rows: [...Array(5).fill(blank), '...#......', '###...####', '####.#####'],
};
const free = () => makeWorld({ seed: 8, puzzle: null });

test(
  'A quiet frame and a command both advance gravity',
  () => {
    const w = free(),
      g = w.game;
    const x = g.piece.col;
    drive(w, null);
    expect(g.dropTimer).toBe(STEP);
    drive(w, 'L');
    expect([g.piece.col, g.dropTimer]).toEqual([x - 1, 2 * STEP]);
  },
  { hint: 'Put the clock outside the key check.' },
);

test(
  'An input gets its chance before the lock expires',
  () => {
    const w = free(),
      g = w.game;
    g.piece.row += dropDistance(g.grid, g.piece);
    const x = g.piece.col;
    g.lockTimer = g.lockDelay - 1;
    drive(w, 'L');
    expect([g.piece.col, w.locks, g.lockTimer]).toEqual([x - 1, 0, STEP]);
  },
  { hint: 'A legal sideways move should reset the lock timer before the elapsed time is paid.' },
);

test(
  'Clear waits finish immediately and the note counts once',
  () => {
    const w = makeWorld({ seed: 3, puzzle: perfect });
    drive(w, 'X');
    expect(w.locks).toBe(1);
    expect(w.last.perfect).toBe(true);
    expect([w.game.clearing, w.game.entryTimer, w.game.events.length]).toEqual([null, null, 0]);
  },
  { hint: 'Collect after giving the engine a chance to move.' },
);

test(
  'An idle puzzle stays still and a slide can lead to a spin',
  () => {
    const w = makeWorld({ seed: 1, puzzle: spin });
    for (let n = 0; n < 34; n++) drive(w, null);
    expect([w.game.piece.row, w.game.dropTimer]).toEqual([0, 0]);
    for (const k of 'CSCX') drive(w, k);
    expect([w.locks, w.last?.spin, w.last?.rows]).toEqual([1, 'full', 2]);
  },
  { hint: 'Puzzles have no automatic fall or lock. Send each actual command to applyKey.' },
);

test(
  'No key is applied after the last piece',
  () => {
    const w = makeWorld({ seed: 9, puzzle: perfect });
    drive(w, 'X');
    const before = JSON.stringify(w);
    drive(w, 'L');
    drive(w, 'X');
    drive(w, null);
    expect(JSON.stringify(w)).toBe(before);
  },
  { hint: 'Call finished before touching any field.' },
);

test(
  'The CPU duel waits for a paired drop and ends at the round limit',
  () => {
    const world = makeWorld({ seed: 8, puzzle: null, rounds: 1 });
    for (let i = 0; i < 30; i++) drive(world, null);
    expect(world.game.piece.row).toBe(0);
    drive(world, 'H');
    expect(world.game.hold).toBe('J');
    drive(world, 'X');
    drive(world, 'X');
    expect(world.locks).toBe(1);
  },
  { hint: 'Check world.autoFall before advancing gravity. A turn-based recording can still use a bag.' },
);
