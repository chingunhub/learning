import { shuffle } from '../src/bag.js';
import { expect } from 'expect';

test(
  'Report · A suspicious shuffle',
  () => {
    const letters = ['L', 'T'];
    const first = shuffle(letters, () => 0);
    const last = shuffle(letters, () => 0.99);
    expect([first.join(''), last.join(''), letters.join('')]).toEqual(['TL', 'LT', 'LT']);
  },
  { hint: 'A valid bag can come out in its original order.' },
);
