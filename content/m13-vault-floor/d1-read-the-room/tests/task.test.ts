import { expect } from 'expect';
import { parseRoom } from '../src/room.js';

test(
  'cell zero can be the spawn and the exit remains terrain',
  () => {
    expect(parseRoom(['@.E'])).toEqual({
      width: 3,
      height: 1,
      tiles: ['.', '.', 'E'],
      spawn: 0,
      exit: 2,
      crates: [],
    });
  },
  { hint: 'Zero is a valid cell index. Use a separate missing value for spawn and exit.' },
);

test(
  'flatten terrain row first and lift all crates in reading order',
  () => {
    const room = parseRoom(['E.#$', 'b@A.', '$aB.']);
    expect(room).toEqual({
      width: 4,
      height: 3,
      tiles: [...'E.#.b.A..aB.'],
      spawn: 5,
      exit: 0,
      crates: [3, 8],
    });
  },
  { hint: 'Append one terrain tile per character. @ and $ leave a floor tile underneath.' },
);

test(
  'incomplete or ambiguous rooms return null',
  () => {
    for (const rows of [['..E'], ['.@.'], ['@@E'], ['@EE'], ['@xE']]) expect(parseRoom(rows)).toBeNull();
  },
  { hint: 'Allow only the blueprint alphabet and require exactly one @ and one E.' },
);

test(
  'empty, non-string, and unequal rows are rejected',
  () => {
    for (const rows of [null, [], [''], '@E', ['@..', '.E'], ['@E', 22]]) expect(parseRoom(rows)).toBeNull();
  },
  { hint: 'Check that you have an array of nonempty strings with a common width before reading cells.' },
);

test(
  'each parse owns its arrays',
  () => {
    const source = Object.freeze(['@$E']);
    const a = parseRoom(source);
    const b = parseRoom(source);
    expect(a.crates).not.toBe(b.crates);
    expect(a.tiles).not.toBe(b.tiles);
    expect(b.crates).toEqual([1]);
    expect(b.tiles[0]).toBe('.');
  },
  { hint: 'Start with new tiles and crates arrays on every call.' },
);
