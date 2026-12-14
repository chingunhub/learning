import { expect } from 'expect';
import * as subject from '../src/feedback.js';
const { history, receiver } = subject;
const hit = (from, at) => ({ from, at, sent: 4 });
const old = { at: 40, lines: 8 },
  now = { at: 60, lines: 20 };
const seats = [{ lastBurst: old }, { lastBurst: now }];
const chunk = (...ids) => ids.map((id) => ({ id, hit: hit(0, 20) }));

test(
  'Two hits in one tick can each produce an effect',
  () => {
    const log = history(),
      hits = [hit(0, 60), hit(1, 60)];
    log.push(hits, seats);
    expect(log.read()).toEqual([
      { id: 1, hit: hits[0], burst: null },
      { id: 2, hit: hits[1], burst: now },
    ]);
    log.read().pop();
    expect(log.read()).toHaveLength(2);
    log.push([hit(0, 80)], [{}]);
    expect(log.read().at(-1).burst).toBeNull();
  },
  {
    hint: 'Count hits individually and check their own seat. Ignore a burst from an earlier tick.',
  },
);

test(
  'Trimming does not rewind the counter',
  () => {
    const log = history(2);
    log.push([hit(0, 20), hit(1, 20), hit(0, 40)], seats);
    expect(log.read().map((e) => e.id)).toEqual([2, 3]);
    log.push([hit(0, 60)], seats);
    expect(log.read().map((e) => e.id)).toEqual([3, 4]);
    const all = history();
    all.push(
      Array.from({ length: 10 }, () => hit(0, 50)),
      seats,
    );
    expect(all.read().map((e) => e.id)).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
  },
  { hint: 'Use a separate increasing counter. Trim after every event.' },
);

test(
  'Repeated tails sound once, including after a quiet arrival',
  () => {
    const heard = [],
      play = receiver(),
      out = (e) => heard.push(e.id);
    play(4, chunk(2, 3), out, true);
    play(4, chunk(3, 4, 4, 5), out);
    play(4, chunk(5, 6), out);
    play(4, chunk(6), out);
    expect(heard).toEqual([4, 5, 6]);
  },
  { hint: 'Advance the highest ID even when the emit call is muted.' },
);

test(
  'An older round cannot reset this one and windows are independent',
  () => {
    const heard = [],
      a = receiver(),
      b = receiver(),
      out = (e) => heard.push(e.id);
    a(1, chunk(5, 6), out);
    a(2, chunk(1), out);
    a(1, chunk(12), out);
    a(2, chunk(1, 3), out);
    b(2, chunk(1), out);
    expect(heard).toEqual([5, 6, 1, 3, 1]);
  },
  { hint: 'Only a higher round resets the last ID. Give each window its own closure.' },
);
