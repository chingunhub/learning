import { current } from '../src/jobs.js';
import { expect } from 'expect';

test(
  'Report · A worker delivers yesterday’s move',
  () => {
    const seat = { id: 'east', version: 8, game: { over: false } };
    const job = { id: seat.id, version: seat.version, ticket: 12 };
    const reply = { ...job, pick: { moves: ['drop'] } };
    const before = current(seat, job, reply);
    seat.version++;
    const after = current(seat, job, reply);
    expect([before, after]).toEqual([true, false]);
  },
  { hint: 'Write down the three versions at the exact instant the reply is checked.' },
);
