import { expect } from 'expect';
import * as subject from '../src/retry.js';
const { retries } = subject;
function fixture(f = () => {}) {
  const calls = [],
    cancelled = [],
    opened = [];
  const c = retries(
    (run, ms) => calls.push({ run, ms }) - 1,
    (n) => cancelled.push(n),
    () => {
      opened.push(true);
      f(c);
    },
  );
  return { c, calls, cancelled, opened };
}

test(
  'Only one pending job, even when its handle is zero',
  () => {
    const { c, calls, cancelled, opened } = fixture();
    expect(c.retry()).toBe(250);
    expect(c.retry()).toBe(false);
    expect(calls).toHaveLength(1);
    expect(opened).toHaveLength(0);
    c.reset();
    c.reset();
    expect(cancelled).toEqual([0]);
    calls[0].run();
    expect(opened).toEqual([]);
  },
  { hint: 'Use a strict null check. Repeating reset after cancellation should be harmless.' },
);

test(
  'The delay grows up to the cap, then starts over after reset',
  () => {
    const { c, calls, opened } = fixture();
    for (const ms of [250, 500, 1000, 2000, 2000, 2000]) {
      expect(c.retry()).toBe(ms);
      expect(c.retry()).toBe(false);
      expect(calls.at(-1).ms).toBe(ms);
      calls.at(-1).run();
    }
    expect(opened).toHaveLength(6);
    c.reset();
    expect(c.retry()).toBe(250);
  },
  {
    hint: 'Advance count on scheduling only. A fired job frees the slot without resetting the count.',
  },
);

test(
  'An old callback cannot consume a newer job',
  () => {
    const { c, calls, opened } = fixture();
    c.retry();
    c.reset();
    c.retry();
    calls[0].run();
    expect(opened).toHaveLength(0);
    expect(c.retry()).toBe(false);
    calls[1].run();
    calls[1].run();
    expect(opened).toHaveLength(1);
    c.retry();
    calls[1].run();
    expect(opened).toHaveLength(1);
    calls[2].run();
    expect(opened).toHaveLength(2);
  },
  { hint: 'Check both generation and pending slot. Do nothing at all if the job is stale.' },
);

test(
  'An attempt can synchronously ask for another',
  () => {
    const { c, calls, opened } = fixture((next) => next.retry());
    c.retry();
    calls[0].run();
    calls[0].run();
    expect(opened).toHaveLength(1);
    expect(calls.map((t) => t.ms)).toEqual([250, 500]);
  },
  { hint: 'Clear the old handle before entering the supplied open function.' },
);
