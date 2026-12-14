import { expect } from 'expect';

import { paint, lift } from '../src/brush.js';

const blank = '..........';
const clean = Array(8).fill(blank);

test(
  'One drag can paint multiple cells on a row',
  () => {
    const input = Object.freeze(clean.slice());
    const next = paint(
      input,
      [
        [0, 0],
        [7, 6],
        [7, 9],
        [7, 6],
        [0, 2],
      ],
      '#',
    );
    expect(next[7]).toBe('......#..#');
    expect(next[0]).toBe('#.#.......');
    expect(input).toEqual(clean);
  },
  { hint: 'Read each row from your working copy. Repeated visits set the same ink.' },
);

test(
  'Erase without wrapping or extending the board',
  () => {
    const a = clean.slice();
    a[5] = '##########';
    const b = paint(
      a,
      [
        [-1, 1],
        [8, 0],
        [2, 10],
        [0, -1],
        [5, 3],
        [1.5, 2],
        [3, 2.2],
      ],
      '.',
    );
    expect(b).toEqual([...clean.slice(0, 5), '###.######', blank, blank]);
    expect(a[5]).toBe('##########');
    expect(paint(a, [], '.')).not.toBe(a);
  },
  { hint: 'Both coordinates must be integers inside the board.' },
);

test(
  'Lifting introduces a gap in the named column',
  () => {
    const a = lift(clean, 0);
    expect(a[7]).toBe('.#########');
    const b = lift(a, 9);
    expect(b.slice(-2)).toEqual(['.#########', '#########.']);
    expect(a[6]).toBe(blank);
  },
  { hint: 'Keep the previous seven rows, then attach the new bottom row.' },
);

test(
  'A lift must never lose a painted square',
  () => {
    for (const c of [-1, 10, 1.2, '2']) expect(lift(clean, c)).toBeNull();
    const a = clean.slice();
    a[0] = '.#........';
    expect(lift(a, 4)).toBeNull();
    expect(a[0]).toBe('.#........');
  },
  { hint: 'Check the first row and the hole before moving anything.' },
);
