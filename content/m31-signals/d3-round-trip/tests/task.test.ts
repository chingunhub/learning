import { expect } from 'expect';
import * as subject from '../src/latency.js';
const pong = (id) => ({ kind: 'pong', id });

test(
  'Two questions keep their own sending times',
  () => {
    const m = subject.meter();
    expect(m.ping(0)).toEqual({ kind: 'ping', id: 1 });
    expect(m.ping(15)).toEqual({ kind: 'ping', id: 2 });
    expect(m.reply(pong(2), 20)).toEqual({ ms: 5, median: 5, spread: 0, samples: [5] });
    expect(m.reply(pong(1), 30)).toEqual({ ms: 30, median: 17.5, spread: 25, samples: [5, 30] });
    expect(subject.meter().ping(42).id).toBe(1);
  },
  { hint: 'Read the timestamp for this ID. Start each meter independently.' },
);

test(
  'Unknown, invalid and repeated replies add nothing',
  () => {
    const m = subject.meter();
    m.ping(100);
    for (const message of [null, { kind: 'ping', id: 1 }, pong(99)])
      expect(m.reply(message, 101)).toBeNull();
    expect(m.reply(pong(1), 90)).toBeNull();
    expect(m.reply(pong(1), 200)).toBeNull();
    m.ping(100);
    expect(m.reply(pong(2), Infinity)).toBeNull();
    m.ping(200);
    expect(m.reply(pong(3), 200).samples).toEqual([0]);
    expect(m.reply(pong(3), 222)).toBeNull();
  },
  { hint: 'Remove an ID as soon as its pong arrives. Zero elapsed time is valid.' },
);

test(
  'Recent history stays chronological and independent',
  () => {
    const m = subject.meter();
    let last;
    for (const n of [100, 4, 3, 27, 6, 450, 12, 11, 8, 15]) {
      const { id } = m.ping(0);
      if (last) last.samples.length = 0;
      last = m.reply(pong(id), n);
    }
    expect(last).toEqual({
      ms: 15,
      median: 11,
      spread: 447,
      samples: [4, 3, 27, 6, 450, 12, 11, 8, 15],
    });
  },
  { hint: 'Sort a copy numerically. Remove old arrivals from the original list before measuring.' },
);

test(
  'Unanswered pings have a limit',
  () => {
    const m = subject.meter();
    for (let n = 0; n < 15; n++) m.ping(n);
    expect(m.reply(pong(3), 22)).toBeNull();
    expect(m.reply(pong(4), 22).ms).toBe(19);
    expect(m.reply(pong(15), 22).ms).toBe(8);
  },
  { hint: 'Remove only the oldest pending entry over twelve.' },
);
