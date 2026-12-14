import { spend } from '../src/bucket.js';
import { expect } from 'expect';

test(
  'Report · A cooldown that never ends',
  () => {
    let balance = { at: 0, credit: 0 };
    const waits = [];
    for (const now of [500, 1000, 1500]) {
      const result = spend(balance, now);
      waits.push(result.wait);
      balance = result.bucket;
    }
    expect(waits).toEqual([1000, 500, 0]);
  },
  { hint: 'Track the credit earned between clicks and the credit actually spent.' },
);
