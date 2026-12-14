import { expect } from 'expect';
import * as subject from '../src/queue.js';
const player = (id, code = '') => ({ id, name: 'Player_' + id, code });
const pair = () => [player('a'), player('b')];

test(
  'Public players can get past a private code',
  () => {
    const [a, b, c, d] = [player('a', 'LAKE'), player('b'), player('c'), player('d', 'LAKE')];
    let line = subject.enter([], a).line;
    line = subject.enter(line, b).line;
    const found = subject.enter(line, c);
    expect(found).toEqual({ line: [a], pair: [b, c] });
    expect(subject.enter(found.line, d)).toEqual({ line: [], pair: [a, d] });
  },
  { hint: 'Blank is a real code. Search the whole line for the first compatible entry.' },
);

test(
  "A duplicate connection can't match or change places",
  () => {
    const [a, b] = pair();
    expect(subject.enter([a, b], { ...b, code: 'TEST' })).toEqual({ line: [a, b], pair: null });
  },
  { hint: 'Reject the duplicate before you try to pair.' },
);

test(
  'Leave and rejoin preserve order',
  () => {
    const [a, b] = pair(),
      c = player('c');
    const before = Object.freeze([a, b, c]);
    expect(subject.withdraw(before, b.id)).toEqual([a, c]);
    expect(subject.withdraw(before, 'absent')).toEqual([a, b, c]);
    expect(subject.enter(before, player('d')).pair).toEqual([a, player('d')]);
  },
  { hint: 'Use an independent array rather than splicing the original.' },
);

test(
  'The rule only sees eligible codes in order',
  () => {
    const a = player('a', 'NOPE'),
      b = player('b'),
      c = { ...player('c'), rating: 1450 };
    const d = player('d'),
      calls = [];
    const found = subject.enter(Object.freeze([a, b, c]), d, (p, q) => {
      calls.push([p.id, q.id]);
      return p === c;
    });
    expect(calls).toEqual([
      ['b', 'd'],
      ['c', 'd'],
    ]);
    expect(found).toEqual({ line: [a, b], pair: [c, d] });
    expect(subject.enter([c], d, () => false)).toEqual({ line: [c, d], pair: null });
  },
  { hint: 'Filter on code before calling the supplied rule. Pass the waiting player first.' },
);
