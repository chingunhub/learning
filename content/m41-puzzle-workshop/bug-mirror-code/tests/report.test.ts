import { expect } from 'expect';
import { rowCode, readCode, share } from '../src/code.js';

test(
  'Report · Through the looking glass',
  () => {
    const edge = { rows: [...Array(7).fill('..........'), '#.........'], goal: 'perfect', queue: 'I' };
    expect([rowCode(edge.rows[7]), rowCode('.........#')]).toEqual(['e8', '01']);
    expect(readCode(share(edge))).toEqual(edge);
  },
  { hint: 'Use a single block instead of a complete puzzle. Which position has weight one?' },
);
