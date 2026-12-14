import { expect } from 'expect';
import { parseRoom } from '../src/room.js';
import { destination } from '../src/walk.js';
const room = parseRoom(['@.A', 'b#B', '..E']);
test(
  'the same cell can have four different neighbors',
  () => {
    const flat = parseRoom(['@..', '...', '..E']);
    expect(['U', 'R', 'D', 'L'].map((key) => destination(flat, 4, key))).toEqual([1, 5, 7, 3]);
  },
  { hint: 'Turn the flat cell into x and y, change one coordinate, then flatten the result.' },
);
test(
  'edges never wrap onto the next row or the previous one',
  () => {
    expect(destination(room, 3, 'L')).toBe(3);
    expect(destination(room, 2, 'R')).toBe(2);
    expect(destination(room, 1, 'U')).toBe(1);
    expect(destination(room, 7, 'D')).toBe(7);
    const wide = parseRoom(['@..E', '....']);
    const tall = parseRoom(['@.', '..', '..', '.E']);
    expect(destination(wide, 5, 'D')).toBe(5);
    expect(destination(tall, 2, 'D')).toBe(4);
    expect(destination(tall, 3, 'R')).toBe(3);
  },
  { hint: 'Check both coordinates before turning them back into a cell number.' },
);
test(
  'wall and wait leave an actor in place',
  () => {
    expect(destination(room, 3, 'R')).toBe(3);
    expect(destination(room, 0, '.')).toBe(0);
    expect(destination(room, 0, '?')).toBe(0);
    expect(destination(room, 0, ['R'])).toBe(0);
  },
  { hint: 'A refused step returns its starting cell, including explicit wait and unknown controls.' },
);
test(
  'only the matching channel allows entry into its door',
  () => {
    expect(destination(room, 1, 'R', ['b'])).toBe(1);
    expect(destination(room, 1, 'R', ['a'])).toBe(2);
    expect(destination(room, 8, 'U', ['b'])).toBe(5);
  },
  { hint: 'Match uppercase door terrain with its lowercase channel in open.' },
);
test(
  'plates and exits are walkable and a closing door allows an actor to leave',
  () => {
    expect(destination(room, 0, 'D')).toBe(3);
    expect(destination(room, 7, 'R')).toBe(8);
    expect(destination(room, 2, 'L', [])).toBe(1);
  },
  { hint: 'Apply terrain rules to the destination. An actor already standing in a door can step out.' },
);
