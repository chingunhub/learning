import { score } from '../src/motif.js';
import { expect } from 'expect';

test(
  'Report · A perfect clear sounds ordinary',
  () => {
    const event = {
      combo: 1,
      chain: 1,
      lost: 0,
      broke: 0,
      rows: 4,
      perfect: false,
      spin: 'none',
    };
    const regular = score(event);
    const perfect = score({ ...event, perfect: true });
    expect([regular.length, perfect.length]).toEqual([4, 6]);
  },
  { hint: 'Look at which branch wins when a note has more than one distinction.' },
);
