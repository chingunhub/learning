import { meter } from '../src/latency.js';
import { expect } from 'expect';

test(
  'Report · The impossible ping graph',
  () => {
    const wire = meter();
    let result;
    for (const delay of [8, 101, 28]) {
      const ping = wire.ping(0);
      result = wire.reply({ kind: 'pong', id: ping.id }, delay);
    }
    expect([result.ms, result.median, result.spread, result.samples]).toEqual([
      28,
      28,
      93,
      [8, 101, 28],
    ]);
  },
  { hint: 'The subtraction may be right. Check the order of the inputs.' },
);
