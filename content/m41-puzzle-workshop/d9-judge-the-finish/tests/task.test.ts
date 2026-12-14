import { expect } from 'expect';

import { hit, judge } from '../src/judge.js';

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
  'Only a real line clear qualifies',
  () => {
    for (const n of [null, {}, { rows: 0, perfect: true }, { perfect: true }, { rows: 3, perfect: false }])
      expect(hit('perfect', n)).toBe(false);
    expect(hit('perfect', { rows: 2, perfect: true })).toBe(true);
    expect(hit('other', { rows: 1, perfect: true })).toBe(false);
  },
  { hint: 'Require positive rows before you inspect the goal.' },
);

test(
  'A full T-spin requires all three facts',
  () => {
    const clear = { rows: 2, type: 'T', spin: 'full' };
    expect(hit('spin', clear)).toBe(true);
    for (const change of [{ type: 'J' }, { spin: 'mini' }, { rows: 0 }, { spin: 'none' }])
      expect(hit('spin', { ...clear, ...change })).toBe(false);
  },
  { hint: 'Check the letter, the spin verdict and the clear count.' },
);

test(
  'Finish at the last required lock, even with trailing silence',
  () => {
    expect(judge(film(perfect, '...X....'))).toBe(4);
    expect(judge(film(pair, 'X'))).toBeNull();
    expect(judge(film(pair, '.XLL.X...'))).toBe(6);
    expect(judge(film(null, 'X'))).toBeNull();
  },
  { hint: 'Count the required locks, then read the first frame with the full count.' },
);

test(
  'The replay earns the spin',
  () => {
    const win = film(spin, 'CSCX..'),
      before = structuredClone(win);
    expect(judge(win)).toBe(4);
    expect(win).toEqual(before);
    expect(judge({ ...film(spin, 'CSX'), winner: true })).toBeNull();
  },
  { hint: 'Recreate the run from its commands. A claim in the tape is not a landing.' },
);
