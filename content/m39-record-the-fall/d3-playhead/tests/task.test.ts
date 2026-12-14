import { expect } from 'expect';

import { player } from '../src/player.js';

import { makeWorld, inspect } from '../src/rules.js';
import { drive } from '../src/drive.js';
const blank = '..........';
const spin = {
  goal: 'spin',
  queue: 'T',
  rows: [...Array(5).fill(blank), '...#......', '###...####', '####.#####'],
};
function film(puzzle, path) {
  const events = [...path].flatMap((key, i) => (key === '.' ? [] : [{ frame: i + 1, key }]));
  return { start: { seed: 42, puzzle }, frames: path.length, events };
}

test(
  'Each seek includes the event at the destination',
  () => {
    const t = film(null, '..L...X.R.');
    const seek = player(t);
    const x = seek(0).game.piece.col;
    expect(seek(2).game.piece.col).toBe(x);
    expect(seek(3).game.piece.col).toBe(x - 1);
    expect(seek(7).locks).toBe(1);
    expect(seek(7).locks).toBe(1);
  },
  { hint: 'Frames are numbered from one. A seek to an unchanged frame should have no side effects.' },
);

test(
  'The player rebuilds the random stream and the event cursor on rewind',
  () => {
    const path = 'HLLX..RCX..LLXRX..XA.X.LL..X......';
    const tape = film(null, path),
      original = structuredClone(tape),
      seek = player(tape);
    const w = makeWorld(tape.start),
      states = [inspect(w)];
    for (const k of path) {
      drive(w, k === '.' ? null : k);
      states.push(inspect(w));
    }
    for (const frame of [7, 14, 26, 11, 0, 2, 26, 10, 100, -1, 2.9, 17]) {
      const i = Math.max(0, Math.min(path.length, Math.floor(frame)));
      expect(inspect(seek(frame))).toEqual(states[i]);
    }
    expect(tape).toEqual(original);
  },
  { hint: 'Rebuild the world, frame and next event index together.' },
);

test(
  'Different readers never advance each other',
  () => {
    const t = film(spin, 'C.S.C.X');
    const a = player(t),
      b = player(t);
    const world = a(1);
    expect(a(4)).toBe(world);
    expect(b(7).locks).toBe(1);
    expect(a(4).locks).toBe(0);
    expect(a(7).last.spin).toBe('full');
  },
  { hint: 'Each call to player needs a fresh world. A forward seek should reuse its world.' },
);

test(
  'A silent ending still advances the piece',
  () => {
    const seek = player(film(null, '.'.repeat(51)));
    expect([seek(51).game.piece.row, seek(51).game.dropTimer]).toEqual([2, 20]);
  },
  { hint: 'Iterate to the requested frame even when the event list is empty.' },
);
