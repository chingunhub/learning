import { expect } from 'expect';
import * as subject from '../src/ticket.js';
const { passes } = subject;
const desk = () => {
  let n = 0;
  return passes(() => 'test-' + ++n);
};

test(
  'A connected seat cannot be taken and a claim works only once',
  () => {
    const book = desk(),
      key = book.issue('master');
    expect(key).toBe('test-1');
    expect(book.claim(key, 10)).toBeNull();
    expect(book.hold('master', 80)).toBe(true);
    expect(book.claim('master', 20)).toBeNull();
    expect(book.claim(key, 79)).toBe('master');
    expect(book.claim(key, 79)).toBeNull();
    expect(book.expire(100)).toEqual([]);
  },
  {
    hint: 'Use the ticket as evidence and the game ID as the value you return. Consume on success.',
  },
);

test(
  'A delayed cleanup never extends the deadline',
  () => {
    const book = desk(),
      key = book.issue('p');
    expect(book.hold('ghost', 80)).toBe(false);
    expect(book.hold('p', 80)).toBe(true);
    expect(book.hold('p', 1000)).toBe(false);
    expect(book.claim(key, 80)).toBeNull();
    expect(book.claim(key, 81)).toBeNull();
    expect(book.expire(81)).toEqual(['p']);
    expect(book.expire(82)).toEqual([]);
  },
  { hint: 'Use now < until for claims. A repeat hold must not change the first deadline.' },
);

test(
  'Renewal and explicit departure both invalidate earlier tickets',
  () => {
    const book = desk(),
      a = book.issue('a');
    book.hold('a', 9);
    const b = book.issue('a');
    expect(b).not.toBe(a);
    expect(book.hold('a', 12)).toBe(true);
    expect(book.claim(a, 8)).toBeNull();
    expect(book.claim(b, 10)).toBe('a');
    const c = book.issue('c');
    book.hold('c', 12);
    book.drop('c');
    expect(book.claim(c, 9)).toBeNull();
  },
  { hint: 'Keep one Map entry per ID, replacing it when you issue.' },
);

test(
  'Cleanup handles a mixture of connected, early and due seats',
  () => {
    const book = desk();
    for (const id of ['a', 'b', 'c', 'd', 'e']) book.issue(id);
    book.hold('a', 10);
    book.hold('c', 8);
    book.hold('d', 11);
    book.hold('e', 10);
    expect(book.expire(10)).toEqual(['a', 'c', 'e']);
    expect(book.expire(100)).toEqual(['d']);
    expect(book.hold('b', 120)).toBe(true);
  },
  {
    hint: 'A null deadline needs a separate guard. Iterate in insertion order and delete each expired entry.',
  },
);
