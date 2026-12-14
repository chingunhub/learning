import { expect } from 'expect';
import * as subject from '../src/club.js';
const { deliveries } = subject;
const note = (key = 'one', scope = 'club') => ({
  key,
  scope,
  body: { type: 'text', text: ' GG! ', from: 'fake' },
  from: 'fake',
});
function desk(limit = 24) {
  const rows = [];
  let costs = 0;
  const seat = {
    name: 'Lake',
    scope: 'club',
    muted: false,
    cost: () => {
      costs++;
      return 0;
    },
    append: (name, data) => rows.push({ name, data }) - 1,
  };
  const send = deliveries(limit);
  return { seat, send, rows, costs: () => costs };
}

test(
  'A lost receipt can be recovered without paying or posting twice',
  () => {
    const { seat, send, rows, costs } = desk();
    expect(send(note(), seat)).toEqual({ status: 'saved', id: 0 });
    expect(send({ ...note(), body: null }, { ...seat, muted: true })).toEqual({
      status: 'saved',
      id: 0,
    });
    expect(rows).toEqual([{ name: 'Lake', data: { type: 'text', text: 'GG!' } }]);
    expect(costs()).toBe(1);
  },
  {
    hint: 'Look up a saved success after checking the audience and key, before all new-post work. Do not use ID truthiness.',
  },
);

test(
  'A receipt belongs to one player and one conversation',
  () => {
    const { seat, send, rows } = desk();
    expect(send(note(), seat).id).toBe(0);
    expect(send(note(), { ...seat, name: 'Other' }).id).toBe(1);
    expect(send(note(), { ...seat, scope: 'duel' })).toEqual({ status: 'closed' });
    expect(send(note('one', 'duel'), { ...seat, scope: 'duel' }).id).toBe(2);
    expect(send(note(), null)).toEqual({ status: 'closed' });
    expect(send(note(), { ...seat, name: '' })).toEqual({ status: 'closed' });
    expect(rows).toHaveLength(3);
  },
  {
    hint: 'A key alone cannot identify a prior write. Verify the server-provided seat and scope first.',
  },
);

test(
  'Invalid and muted posts do not consume credit or reserve a key',
  () => {
    const { seat, send, rows, costs } = desk();
    for (const key of ['', false, 'two words', '?', 'x'.repeat(49)])
      expect(send(note(key), seat)).toEqual({ status: 'invalid' });
    expect(send(note(), { ...seat, muted: true })).toEqual({ status: 'muted' });
    expect(send({ ...note(), body: { type: 'sticker', id: 'other' } }, seat)).toEqual({
      status: 'invalid',
    });
    expect(costs()).toBe(0);
    expect(rows).toHaveLength(0);
    expect(send(note(), seat)).toEqual({ status: 'saved', id: 0 });
  },
  {
    hint: 'Check mute and the previous drill’s body parser before calling cost. Only a successful append is remembered.',
  },
);

test(
  'Temporary refusal can be retried with the same sticker',
  () => {
    const { seat, send, rows } = desk();
    const p = { ...note('A_9-z'), body: { type: 'sticker', id: 'gg', url: 'other' } };
    expect(send(p, { ...seat, cost: () => 380 })).toEqual({ status: 'wait', wait: 380 });
    expect(send(p, seat)).toEqual({ status: 'saved', id: 0 });
    expect(rows[0].data).toEqual({ type: 'sticker', id: 'gg' });
  },
  { hint: 'Return the wait without appending or caching the attempt.' },
);

test(
  'The oldest success eventually leaves the window',
  () => {
    const { seat, send, rows } = desk(2);
    for (const key of ['a', 'b', 'a', 'c', 'b', 'a']) send(note(key), seat);
    expect(rows).toHaveLength(4);
    expect(send(note('a'), seat).id).toBe(3);
  },
  {
    hint: 'Only new successes affect insertion order. A duplicate lookup should not refresh or evict a receipt.',
  },
);
