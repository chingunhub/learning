import { expect } from 'expect';
import * as subject from '../src/pool.js';
import { roster } from '../src/roster.js';
import { control, forget } from '../src/pilot.js';
const rivals = () =>
  roster(
    ['master', 'perfect', 'adaptive'].map((face) => ({ face, id: face })),
    4,
  ).seats;
function mock() {
  const lanes = [],
    errors = [];
  const spawn = () => {
    const sent = [];
    const worker = {
      sent,
      ends: 0,
      postMessage(job) {
        sent.push(job);
      },
      terminate() {
        this.ends++;
      },
      reply(pick, i = sent.length - 1) {
        this.onmessage({ data: { ...sent[i], pick } });
      },
    };
    lanes.push(worker);
    return worker;
  };
  return { lanes, errors, spawn, failed: (e) => errors.push(e) };
}

test(
  'Leave headroom and cap the default',
  () => {
    expect([undefined, NaN, Infinity, 0, 1, 2, 3, 4.8, 128].map(subject.poolSize)).toEqual([
      1, 1, 1, 1, 1, 1, 2, 3, 4,
    ]);
  },
  { hint: 'Non-finite hints fall back to one. Reserve a processor before clamping.' },
);

test(
  'Distinct lanes keep working even when one search is slow',
  () => {
    const { lanes, spawn, failed } = mock(),
      seats = rivals();
    const pool = subject.createPool(2, spawn, failed);
    expect(lanes).toHaveLength(2);
    for (const seat of seats) expect(pool.ask(seat)).toBeUndefined();
    expect(lanes.map((w) => w.sent.map((job) => job.id))).toEqual([['master'], ['perfect']]);
    lanes[1].reply('early');
    expect(lanes[1].sent[1].id).toBe('adaptive');
    expect(pool.ask(seats[1])).toBe('early');
    expect(pool.ask(seats[0])).toBeUndefined();
    lanes[0].reply(null);
    expect(pool.ask(seats[0])).toBeNull();
  },
  { hint: "Don't wait for the first lane before using the second. Pump when a worker finishes." },
);

test(
  'A stale completion frees its own lane, a duplicate cannot take the next one',
  () => {
    const { lanes, spawn, failed } = mock(),
      [a, b, c] = rivals();
    const pool = subject.createPool(1, spawn, failed);
    pool.ask(a);
    pool.ask(b);
    pool.ask(c);
    control(a, true);
    lanes[0].reply('stale');
    expect(lanes[0].sent).toHaveLength(2);
    lanes[0].reply('duplicate', 0);
    expect(lanes[0].sent).toHaveLength(2);
    lanes[0].reply('B');
    expect(lanes[0].sent).toHaveLength(3);
    expect(pool.ask(b)).toBe('B');
  },
  { hint: 'A matching ticket frees a lane even when finish returns false. Ignore other tickets.' },
);

test(
  'Stopping twice ignores both late replies and new work',
  () => {
    const { lanes, spawn, failed, errors } = mock(),
      [a, b] = rivals();
    const pool = subject.createPool(2, spawn, failed);
    pool.ask(a);
    pool.stop();
    pool.stop();
    lanes[0].reply('late');
    lanes[1].onerror('late');
    expect(pool.ask(b)).toBeUndefined();
    expect(lanes.map((w) => [w.ends, w.sent.length])).toEqual([
      [1, 1],
      [1, 0],
    ]);
    expect(errors).toEqual([]);
  },
  { hint: 'Set stopped before terminating the workers and guard every callback.' },
);

test(
  'A failed worker ends the whole pool once',
  () => {
    for (const event of ['onerror', 'onmessageerror']) {
      const { lanes, spawn, failed, errors } = mock();
      const pool = subject.createPool(2, spawn, failed);
      lanes[1][event]('broken');
      lanes[0][event]('again');
      pool.stop();
      expect(errors).toEqual(['broken']);
      expect(lanes.map((w) => w.ends)).toEqual([1, 1]);
    }
  },
  { hint: 'Use the same abort handler for both worker errors.' },
);

test(
  'Clean up partial startup and sends that throw',
  () => {
    for (const when of ['start', 'send']) {
      const { lanes, spawn, failed, errors } = mock();
      const build = () => {
        if (when === 'start' && lanes.length) throw Error('start');
        const w = spawn();
        w.postMessage = () => {
          throw Error('send');
        };
        return w;
      };
      const pool = subject.createPool(2, build, failed);
      pool.ask(rivals()[0]);
      expect(errors.map((e) => e.message)).toEqual([when]);
      expect(lanes.length).toBeGreaterThan(0);
      expect(lanes.every((w) => w.ends === 1)).toBe(true);
    }
  },
  {
    hint: "A synchronous exception won't reach onerror. Catch it in the code that spawns or sends.",
  },
);
