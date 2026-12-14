import { expect } from 'expect';

import { branch, replaceKey } from '../src/edit.js';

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
const tape = film(spin, 'C.S.C..X....');

test(
  'A cut keeps its boundary and the empty lead-in to the next move',
  () => {
    expect(branch(tape, 3)).toEqual(film(spin, 'C.S'));
    expect(branch(tape, 4.8)).toEqual(film(spin, 'C.S.'));
    expect(branch(tape, -3)).toEqual(film(spin, ''));
    expect(branch(tape, 40)).toEqual(tape);
  },
  { hint: 'Clamp the request and include any event exactly on the cut.' },
);

test(
  'The child owns its events and its opening position',
  () => {
    const parent = structuredClone(tape);
    for (const save of [branch(tape, 6), replaceKey(tape, 2, 'Z')]) {
      save.start.puzzle.rows[0] = '...#......';
      save.events[0].key = 'L';
    }
    expect(tape).toEqual(parent);
  },
  { hint: 'Copy the events themselves and the nested puzzle.' },
);

test(
  'Replacing, inserting and erasing each affect only one frame',
  () => {
    expect(replaceKey(tape, 3, 'A')).toEqual(film(spin, 'C.A.C..X....'));
    expect(replaceKey(tape, 5, null)).toEqual(film(spin, 'C.S....X....'));
    expect(replaceKey(tape, 4, 'R')).toEqual(film(spin, 'C.SRC..X....'));
    expect(replaceKey(tape, 12, 'X')).toEqual(film(spin, 'C.S.C..X...X'));
    expect(replaceKey(tape, 2, null)).toEqual(tape);
  },
  { hint: 'Keep the duration fixed and sort by frame number, including double digits.' },
);

test(
  'The first and last outside positions are protected',
  () => {
    for (const f of [0, -4, 13, 1.5, NaN]) {
      const copy = replaceKey(tape, f, 'X');
      expect(copy).toEqual(tape);
      expect(copy).not.toBe(tape);
    }
  },
  { hint: 'A frame must be an integer from 1 to the duration inclusive.' },
);
