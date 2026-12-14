import { expect } from 'expect';
import * as subject from '../src/queue.js';
import { roster } from '../src/roster.js';
import { control, forget } from '../src/pilot.js';
const rivals = () =>
  roster(
    ['master', 'perfect', 'adaptive'].map((face) => ({ face, id: face })),
    4,
  ).seats;
const answer = (job, label) => ({
  id: job.id,
  version: job.version,
  ticket: job.ticket,
  pick: label,
});

test(
  'Sixty frames create one job, a new queue starts fresh',
  () => {
    const q = subject.queue(),
      other = subject.queue(),
      [a, b] = rivals();
    for (let frame = 0; frame < 60; frame++) expect(q.ask(a)).toBeUndefined();
    q.ask(b);
    q.ask(a);
    expect(q.next()).toMatchObject({ id: a.id, ticket: 1 });
    expect(q.next()).toMatchObject({ id: b.id, ticket: 2 });
    expect(q.next()).toBeUndefined();
    expect(other.next()).toBeUndefined();
    other.ask(a);
    expect(other.next().ticket).toBe(1);
  },
  { hint: 'Use a Map local to queue and reuse entries with the same seat and version.' },
);

test(
  'The second worker can finish first',
  () => {
    const [a, b] = rivals(),
      q = subject.queue();
    q.ask(a);
    q.ask(b);
    const first = q.next(),
      second = q.next();
    expect(q.finish(answer(second, 'B'))).toBe(true);
    expect(q.finish(answer(second, 'wrong'))).toBe(false);
    expect(q.ask(a)).toBeUndefined();
    expect(q.ask(b)).toBe('B');
    expect(q.finish(answer(first, 'A'))).toBe(true);
    expect(q.ask(a)).toBe('A');
    expect(q.next()).toBeUndefined();
  },
  { hint: 'Index replies by id and keep the ready result until the right caller asks.' },
);

test(
  'An undispatched ticket or an old response cannot steal a slot',
  () => {
    const [a] = rivals(),
      q = subject.queue();
    q.ask(a);
    const early = { id: a.id, ticket: 1, version: a.version, pick: 'early' };
    expect(q.finish(early)).toBe(false);
    const old = q.next();
    forget(a);
    q.ask(a);
    const job = q.next();
    expect(job.ticket).toBe(2);
    expect(q.finish(answer(old, 'old'))).toBe(false);
    expect(q.finish(answer(job, null))).toBe(true);
    expect(q.ask(a)).toBeNull();
    expect(q.ask(a)).toBeUndefined();
  },
  { hint: 'Require the sent flag and match the whole ticket. Keep a separate ready flag.' },
);

test(
  'Replacement jobs go to the back, stale waiting jobs vanish',
  () => {
    const [a, b, c] = rivals(),
      q = subject.queue();
    q.ask(a);
    q.ask(b);
    q.ask(c);
    forget(a);
    q.ask(a);
    control(b, true);
    expect(q.next().id).toBe(c.id);
    expect(q.next().ticket).toBe(4);
    expect(q.next()).toBeUndefined();
  },
  { hint: 'Delete the entry before setting it again. Re-check a waiting seat at dispatch.' },
);

test(
  'A driver change can invalidate a completed or pending job',
  () => {
    const [a, b, c] = rivals(),
      q = subject.queue();
    q.ask(a);
    q.ask(b);
    const old = q.next(),
      other = q.next();
    expect(q.finish(answer(old, 3))).toBe(true);
    control(a, true);
    control(a, false);
    control(b, true);
    expect(q.finish(answer(other, 4))).toBe(false);
    expect(q.ask(a)).toBeUndefined();
    expect(q.next().version).toBe(a.version);
    q.ask(b);
    c.game.over = true;
    q.ask(c);
    expect(q.next()).toBeUndefined();
  },
  { hint: 'Look at the live seat and its version again, even before returning a completed pick.' },
);

test(
  "A new object with the same name cannot collect an old match's answer",
  () => {
    const q = subject.queue(),
      [a] = rivals(),
      [again] = rivals();
    q.ask(a);
    const old = q.next();
    q.finish(answer(old, 42));
    expect(q.ask(again)).toBeUndefined();
    expect(q.next().ticket).toBe(2);
  },
  { hint: 'The seat itself must match, alongside its version.' },
);
