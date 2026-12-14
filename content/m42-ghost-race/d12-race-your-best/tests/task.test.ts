import { expect } from 'expect';

import { bestRun, race } from '../src/race.js';

const blank = '..........';
const perfect = { goal: 'perfect', queue: 'I', rows: [...Array(7).fill(blank), '###....###'] };
const spin = {
  goal: 'spin',
  queue: 'T',
  rows: [...Array(5).fill(blank), '...#......', '###...####', '####.#####'],
};
const pair = { goal: 'perfect', queue: 'OO', rows: [...Array(6).fill(blank), '##....####', '##....####'] };
function film(puzzle, path) {
  const events = [...path].flatMap((key, i) => (key === '.' ? [] : [{ frame: i + 1, key }]));
  return { start: { seed: 42, puzzle }, frames: path.length, events };
}

test(
  'A ghost must solve exactly the selected puzzle',
  () => {
    const fast = film(perfect, 'X');
    expect(bestRun(spin, fast, null)).toBeNull();
    expect(bestRun(spin, film(spin, 'CSX'), film(null, 'X'))).toBeNull();
    expect(bestRun(null, null, fast)).toBeNull();
    expect(bestRun(perfect, fast, film(pair, 'XLLX'))).toEqual(fast);
  },
  { hint: 'Match the whole board code before accepting a claimed time.' },
);

test(
  'Choose by finish frame and leave the first winner on ties',
  () => {
    const a = film(spin, 'C.SCX........'),
      b = film(spin, 'CSC..X');
    const tie = film(spin, 'CS.CX');
    expect(bestRun(spin, a, b)).toEqual(a);
    expect(bestRun(spin, b, a)).toEqual(a);
    const saved = bestRun(spin, a, tie);
    expect(saved).toEqual(a);
    saved.events[0].key = 'D';
    saved.start.puzzle.rows[0] = '#.........';
    expect(a.events[0].key).toBe('C');
    expect(a.start.puzzle.rows[0]).toBe(blank);
  },
  { hint: 'The final silent tail costs nothing. Keep an independent winning tape.' },
);

test(
  'Finish times only count when the playhead reaches them',
  () => {
    const at = race(film(perfect, '..X.'));
    expect(at(0, null).winner).toBeNull();
    expect(at(1, 2).winner).toBeNull();
    expect(at(2, 2).winner).toBe('you');
    expect(at(5, 2).winner).toBe('you');
    expect(at(3, 3).winner).toBe('tie');
    expect(at(4, 4).winner).toBe('ghost');
    expect(at(4, null).winner).toBe('ghost');
  },
  { hint: 'Ignore future finishes and compare the times that have actually passed.' },
);

test(
  'Rewinding the race also rewinds the ghost',
  () => {
    const tape = film(spin, 'CSCX..');
    const before = structuredClone(tape);
    const at = race(tape);
    const first = at(1, null);
    expect(first.ghost.game.piece.rotation).toBe(1);
    expect(at(6, null).ghost.last.spin).toBe('full');
    const earlier = at(2, null);
    expect([earlier.ghost.locks, earlier.winner]).toEqual([0, null]);
    expect(tape).toEqual(before);
  },
  { hint: 'Use a player for the ghost and seek to the requested race frame.' },
);
