import { cancel, waiting } from '../src/packets.js';
import { expect } from 'expect';

test(
  'Report · The rest of the attack disappears',
  () => {
    const queue = [
      { from: 'West', lines: 3, gap: 0, at: 800 },
      { from: 'East', lines: 5, gap: 8, at: 900 },
    ];
    const result = cancel(queue, 4);
    expect([
      result.cancelled,
      result.outgoing,
      waiting(result.pending),
      result.pending[0]?.gap,
    ]).toEqual([4, 0, 4, 8]);
  },
  { hint: 'Track the defence spent on each packet.' },
);
