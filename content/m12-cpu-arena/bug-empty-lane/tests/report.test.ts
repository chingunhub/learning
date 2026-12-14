import { compareTrials } from '../src/compare.js';
import { expect } from 'expect';

test(
  'Report · A missing run changes the mean',
  () => {
    const first = [
      { seed: 7, lines: 5, end: 'limit' },
      { seed: 8, lines: 1, end: 'limit' },
      { seed: 9, lines: 6, end: 'limit' },
    ];
    const other = [{ seed: 9, lines: 10, end: 'limit' }];
    const result = compareTrials(first, other);
    expect([result.pairs, result.meanDelta]).toEqual([[{ seed: 9, delta: 4 }], 4]);
  },
  {
    hint: 'The report contains the actual comparisons. Count those before calculating an average.',
  },
);
