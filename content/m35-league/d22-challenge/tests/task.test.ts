import { expect } from 'expect';
import * as subject from '../src/challenge.js';
const { offers } = subject;
const desk = () => {
  let n = 0;
  return offers(() => 'id' + ++n);
};
const ok = () => true,
  no = () => false;
const invite = (d, a, b) => d.offer(a, b, 10, ok);

test(
  'Only relevant invitations are visible and fresh',
  () => {
    const d = desk();
    const ab = invite(d, 'a', 'b'),
      cb = invite(d, 'c', 'b');
    invite(d, 'e', 'f');
    expect(ab).toBe('id1');
    expect(cb).toBe('id2');
    expect(d.list('a', 11)).toEqual([{ key: ab, from: 'a', to: 'b', until: 20010 }]);
    d.list('b', 11)[0].to = 'e';
    expect(d.list('b', 11).map((v) => v.key)).toEqual([ab, cb]);
  },
  { hint: 'Copy the matching rows. Keep multiple senders to the same person.' },
);

test(
  'Check both the invitation and the response',
  () => {
    const d = desk();
    expect(invite(d, 'a', 'a')).toBeNull();
    expect(d.offer('a', 'b', 1, no)).toBeNull();
    const ab = invite(d, 'a', 'b');
    expect(invite(d, 'a', 'c')).toBeNull();
    expect(invite(d, 'b', 'a')).toBeNull();
    expect(d.answer('a', ab, true, 12, ok)).toBeNull();
    expect(d.answer('b', ab, 'true', 13, ok)).toBeNull();
    expect(d.list('b', 14)).toHaveLength(1);
    expect(d.answer('b', ab, true, 15, no)).toBeNull();
    expect(d.answer('b', ab, true, 16, ok)).toBeNull();
  },
  {
    hint: 'Only a correctly typed reply from the target consumes the offer. Recheck allowed, then start only a free pair.',
  },
);

test(
  'Accepting clears both players without disturbing other pairs',
  () => {
    const d = desk();
    const ab = invite(d, 'a', 'b');
    invite(d, 'c', 'a');
    invite(d, 'b', 'd');
    invite(d, 'e', 'f');
    expect(d.answer('b', ab, true, 15, ok)).toEqual(['a', 'b']);
    expect(d.answer('b', ab, true, 15, ok)).toBeNull();
    for (const id of ['a', 'b', 'c', 'd']) expect(d.list(id, 16)).toEqual([]);
    expect(d.list('e', 16)).toHaveLength(1);
  },
  {
    hint: 'Clear every offer touching either successful participant. Leave all other pairs alone.',
  },
);

test(
  'Declines, deadlines and departure all free the sender',
  () => {
    const d = desk();
    const ab = invite(d, 'a', 'b');
    expect(d.answer('b', ab, false, 11, ok)).toBeNull();
    expect(d.list('a', 12)).toEqual([]);
    const ac = d.offer('a', 'c', 20, ok);
    expect(d.list('a', 20019)).toHaveLength(1);
    expect(d.answer('c', ac, true, 20020, ok)).toBeNull();
    expect(d.offer('a', 'b', 20021, ok)).toBeTruthy();
    expect(d.offer('a', 'd', 40021, ok)).toBeTruthy();
    d.clear('d');
    expect(d.list('a', 40022)).toEqual([]);
  },
  { hint: 'Sweep before offering and answering. A cleared target must release the sender too.' },
);
