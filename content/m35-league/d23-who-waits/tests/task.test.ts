import { expect } from 'expect';
import * as subject from '../src/ladder.js';
const { radius, pairRanked } = subject;
const p = (id, rating, since = 0) => ({ id, rating, since });

test(
  'Boundaries count complete waits',
  () => {
    expect([-5, 0, 1499, 1500, 2999, 3000, 8999, 9000, 50000].map(radius)).toEqual([
      50,
      50,
      50,
      100,
      100,
      150,
      300,
      Infinity,
      Infinity,
    ]);
  },
  { hint: 'Clamp below zero and handle 9000 exactly before using floor.' },
);

test(
  'A veteran waiter cannot pull a newcomer outside their range',
  () => {
    const line = [p('A', 1200), p('B', 1100, 9000)];
    expect(pairRanked(line, 9000)).toBeNull();
    expect(pairRanked(line, 10499)).toBeNull();
    expect(pairRanked(line, 10500)).toEqual(['A', 'B']);
    expect(pairRanked([p('A', 500), p('B', 3000)], 9000)).toEqual(['A', 'B']);
  },
  { hint: 'Subtract since from now for each player, then keep the smaller radius.' },
);

test(
  'The earliest eligible player chooses the closest available match',
  () => {
    const line = [p('A', 1000), p('B', 960), p('C', 1040), p('D', 975), p('E', 1041)];
    const saved = structuredClone(line);
    expect(pairRanked(line, 100)).toEqual(['A', 'D']);
    expect(pairRanked(line, 100, (a, b) => b !== 'D')).toEqual(['A', 'B']);
    expect(line).toEqual(saved);
  },
  {
    hint: 'A perfect pair later in the line does not take priority. Do not sort the waiting line in place.',
  },
);

test(
  'Look past an unmatched player without pairing blocked or duplicate IDs',
  () => {
    const line = [p('A', 1500), p('B', 950), p('C', 975), p('D', 925)];
    expect(pairRanked(line, 0)).toEqual(['B', 'C']);
    expect(pairRanked(line, 0, (a, b) => a !== 'B' && b !== 'B')).toEqual(['C', 'D']);
    expect(pairRanked(line, 20000, () => false)).toBeNull();
    expect(pairRanked([p('X', 9), p('X', 9)], 0)).toBeNull();
    expect(pairRanked([], 100)).toBeNull();
  },
  {
    hint: 'Keep looking after an empty inner loop and apply allowed to IDs before ranking candidates.',
  },
);
