import { expect } from 'expect';
import * as subject from '../src/uplink.js';
const { uplink } = subject;
const sent = (u, now = 0) => {
  const out = [];
  u.flush(now, (c) => {
    out.push(c);
    return true;
  });
  return out;
};
const add = (u, n) => {
  for (let i = 0; i < n; i++) u.press('x');
};

test(
  'A refused key has no number and timing stays local',
  () => {
    const u = uplink(4, 21);
    expect(u.press('p')).toBe(false);
    expect(u.press('ArrowLeft')).toBe(true);
    expect(u.press('up:ArrowLeft')).toBe(true);
    expect(sent(u)).toEqual([
      { kind: 'input', key: 'ArrowLeft', seq: 22, round: 4 },
      { kind: 'input', key: 'up:ArrowLeft', seq: 23, round: 4 },
    ]);
    u.pending().pop();
    expect(u.pending()).toEqual(['ArrowLeft', 'up:ArrowLeft']);
    expect(sent(u, 800).at(-1)).toEqual({ kind: 'input', key: 'up:ArrowLeft', seq: 23, round: 4 });
  },
  { hint: 'Assign a sequence only after validation. Build a fresh object for the wire.' },
);

test(
  'The window moves with played inputs',
  () => {
    const u = uplink(1);
    add(u, 18);
    expect(sent(u).map((c) => c.seq)).toEqual(Array.from({ length: 12 }, (_, i) => 1 + i));
    u.update({ round: 1, ack: 0, last: 12 });
    expect(sent(u, 900)).toEqual([]);
    u.update({ round: 1, ack: 4, last: 12 });
    expect(sent(u, 950).map((c) => c.seq)).toEqual([13, 14, 15, 16]);
    expect(u.pending()).toHaveLength(14);
  },
  {
    hint: 'Only move the right edge when ack changes. A receipt can stop a retry without freeing a slot.',
  },
);

test(
  'The earliest retry is inclusive and a blocked send stops',
  () => {
    const u = uplink(1);
    add(u, 5);
    const seen = [];
    u.flush(0, (c) => {
      seen.push(c.seq);
      return c.seq !== 3;
    });
    expect(seen).toEqual([1, 2, 3]);
    expect(sent(u, 4).map((c) => c.seq)).toEqual([3, 4, 5]);
    expect(sent(u, 799)).toEqual([]);
    expect(sent(u, 800).map((c) => c.seq)).toEqual([1, 2]);
  },
  { hint: 'A failed send has no timestamp. Zero is a real one.' },
);

test(
  'A stale or impossible picture changes neither counter',
  () => {
    const u = uplink(3);
    for (const key of ['x', 'z', 'c', 'v']) u.press(key);
    sent(u);
    u.update({ round: 3, ack: 1, last: 3 });
    for (const [round, ack, last] of [
      [2, 4, 4],
      [3, 0, 4],
      [3, 2, 2],
      [3, 4, 3],
      [3, 2, 5],
      [3, 2.5, 4],
      [3, 3, 3.4],
      [3, 2, undefined],
    ])
      u.update({ round, ack, last });
    expect(u.pending()).toEqual(['z', 'c', 'v']);
    expect(sent(u, 910).map((c) => c.seq)).toEqual([4]);
    u.update({ round: 3, ack: 4, last: 4 });
    expect(u.pending()).toEqual([]);
  },
  {
    hint: 'Compare round, both old values, integer types and the proposed order before committing.',
  },
);

test(
  'A long stall cannot grow the queue forever',
  () => {
    const u = uplink(2);
    add(u, 64);
    expect(u.press('z')).toBe(false);
    expect(u.pending()).toHaveLength(64);
    for (let i = 1; i <= 6; i++) {
      sent(u);
      const end = Math.min(i * 12, 64);
      u.update({ round: 2, ack: end, last: end });
    }
    expect(u.press('z')).toBe(true);
    expect(sent(u)[0].seq).toBe(65);
  },
  { hint: 'Count all unplayed commands, even the ones still waiting for a slot.' },
);
