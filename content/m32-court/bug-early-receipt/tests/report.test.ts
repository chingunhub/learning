import { inbox, accept, confirm } from '../src/inbox.js';
import { expect } from 'expect';

test(
  'Report · A move disappears in transit',
  () => {
    const box = inbox(7);
    const seat = { commandQueue: ['left'] };
    accept(box, { kind: 'input', round: 7, seq: 1, key: 'x' });
    confirm(box, seat);
    const early = [box.last, box.ack, box.queued.length];
    seat.commandQueue = [];
    confirm(box, seat);
    expect([early, box.ack, box.queued.length]).toEqual([[1, 0, 1], 1, 0]);
  },
  { hint: 'Check which queue still has work. There is more than one queue.' },
);
