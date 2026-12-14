import { expect } from 'expect';

import { pack, unpack } from '../src/archive.js';

import { LIMIT } from '../src/rules.js';
const blank = '..........';
const perfect = { goal: 'perfect', queue: 'I', rows: [...Array(7).fill(blank), '###....###'] };
const pair = { goal: 'perfect', queue: 'OO', rows: [...Array(6).fill(blank), '##....####', '##....####'] };
function film(puzzle, path) {
  const events = [...path].flatMap((key, i) => (key === '.' ? [] : [{ frame: i + 1, key }]));
  return { start: { seed: 42, puzzle }, frames: path.length, events };
}
const encode = (info = {}) =>
  JSON.stringify({ version: 1, start: { seed: 42, puzzle: null }, frames: 4, inputs: [[3, 'L']], ...info });

test(
  'A tape becomes compact versioned text',
  () => {
    const tape = film(null, '..L.');
    expect(pack(tape)).toBe(encode());
    expect(unpack(encode())).toEqual(tape);
    expect(unpack(pack(film(pair, '...XLLX.')))).toEqual(film(pair, '...XLLX.'));
    expect(unpack(pack(film(null, '')))).toEqual(film(null, ''));
  },
  { hint: 'Write version, start, frames and pairs. Turn each pair back into an event.' },
);

test(
  'Missing data, oversize text and invalid starts are refused',
  () => {
    for (const bad of ['not JSON', 'null', '{}', null, 5, encode() + ' '.repeat(100001)])
      expect(unpack(bad)).toBeNull();
    for (const change of [
      { version: 2 },
      { start: null },
      { start: { seed: -1, puzzle: null } },
      { start: { seed: 42, puzzle: {} } },
      { frames: -1 },
      { frames: 4.1 },
      { frames: LIMIT + 1 },
    ])
      expect(unpack(encode(change))).toBeNull();
  },
  {
    hint: 'Check the text length and version, validate the start, then require an integer duration in range.',
  },
);

test(
  'Only sorted, unique, legal input pairs get in',
  () => {
    for (const inputs of [
      null,
      {},
      ['L'],
      [[0, 'X']],
      [[5, 'X']],
      [[1.1, 'R']],
      [
        [2, 'C'],
        [1, 'S'],
      ],
      [
        [3, 'D'],
        [3, 'R'],
      ],
      [[1, 'P']],
      [[1, 'X', 3]],
      [[1, null]],
    ]) {
      expect(unpack(encode({ inputs }))).toBeNull();
    }
  },
  { hint: 'Reject out-of-order inputs. Do not sort or silently repair a downloaded tape.' },
);

test(
  'The last allowed frame can be used and unrelated data stays out',
  () => {
    const start = { seed: 42, puzzle: { ...perfect, claimed: 123 }, points: 7000 };
    const decoded = unpack(encode({ start, score: 5, frames: LIMIT, inputs: [[LIMIT, 'X']] }));
    expect(decoded).toEqual({
      start: { seed: 42, puzzle: perfect },
      frames: LIMIT,
      events: [{ frame: LIMIT, key: 'X' }],
    });
  },
  { hint: 'Build the new object from the named pieces. Do not copy a claimed result.' },
);

test(
  'A turn-based lane carries its own round limit',
  () => {
    const start = { seed: 42, puzzle: null, rounds: 3 };
    const tape = { start, frames: 2, events: [{ frame: 2, key: 'X' }] };
    expect(unpack(pack(tape))).toEqual(tape);
    for (const rounds of [0, -1, 1.5, 13, null, '2'])
      expect(unpack(encode({ start: { ...start, rounds } }))).toBeNull();
    expect(unpack(encode({ start: { ...start, puzzle: perfect } }))).toBeNull();
  },
  { hint: 'Use validStart. A duel stores rounds with a normal seed and no puzzle.' },
);
