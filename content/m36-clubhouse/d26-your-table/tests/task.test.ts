import { expect } from 'expect';
import * as subject from '../src/safety.js';
const { rules } = subject;
const make = () => {
  const book = { host: 'Owner', blocks: [], muted: [], reports: [] };
  return { book, r: rules(book) };
};
const post = (id, from = 'B') => ({ id, from, body: { type: 'text', text: 'test' } });

test(
  'Two directions are saved independently but block both ways',
  () => {
    const { book, r } = make();
    expect(r.block('A', 'A', true)).toBe(false);
    expect(r.block('A', 'B', 1)).toBe(false);
    expect(r.block('A', 'B', true)).toBe(true);
    expect(r.block('A', 'B', true)).toBe(false);
    expect(r.blocked('B', 'A')).toBe(true);
    expect(r.blocked('A', 'C')).toBe(false);
    expect(r.block('B', 'A', true)).toBe(true);
    expect(r.block('A', 'B', false)).toBe(true);
    expect(r.block('A', 'B', false)).toBe(false);
    expect(book.blocks).toEqual([['B', 'A']]);
    expect(r.blocked('A', 'B')).toBe(true);
    expect(r.block('B', 'A', false)).toBe(true);
    expect(r.blocked('A', 'B')).toBe(false);
  },
  { hint: 'Use both directions for blocked but an exact ordered match for a change.' },
);

test(
  'Reports are copies of eligible server posts',
  () => {
    const { book, r } = make();
    const row = post('m');
    expect(r.report('A', row)).toBe(true);
    row.body.text = 'changed';
    expect(book.reports).toEqual([
      { id: 'm', from: 'B', by: 'A', body: { type: 'text', text: 'test' } },
    ]);
    expect(r.report('C', row)).toBe(false);
    expect(r.report('B', post(2))).toBe(false);
    expect(r.report('A', undefined)).toBe(false);
    r.block('B', 'A', true);
    expect(r.report('A', post(3))).toBe(false);
  },
  { hint: 'Check for a missing row and both block directions. Store your own copy of the body.' },
);

test(
  'Only a real host decision may take a report out of the queue',
  () => {
    const { book, r } = make();
    r.report('A', post(1));
    r.report('A', post(2));
    for (const args of [
      ['A', 1, 'mute'],
      ['Owner', 9, 'mute'],
      ['Owner', 2, 'ban'],
    ])
      expect(r.resolve(...args)).toBe(false);
    expect(book.reports).toHaveLength(2);
    expect(book.muted).toEqual([]);
    expect(r.resolve('Owner', 1, 'dismiss')).toBe(true);
    expect(book.reports.map((row) => row.id)).toEqual([2]);
    expect(book.muted).toEqual([]);
    expect(r.resolve('Owner', 2, 'mute')).toBe(true);
    expect(book.muted).toEqual(['B']);
    expect(r.resolve('Owner', 2, 'mute')).toBe(false);
  },
  { hint: 'Validate the role, report and supported choice before splicing.' },
);

test(
  'Mute once and unmute only with permission',
  () => {
    const { book, r } = make();
    r.report('A', post(1));
    r.report('A', post(2));
    r.resolve('Owner', 1, 'mute');
    r.resolve('Owner', 2, 'mute');
    expect(book.muted).toEqual(['B']);
    expect(r.restore('B', 'B')).toBe(false);
    expect(r.restore('Owner', 'C')).toBe(false);
    expect(r.restore('Owner', 'B')).toBe(true);
    expect(book.muted).toEqual([]);
    expect(r.restore('Owner', 'B')).toBe(false);
  },
  { hint: 'Two reports about one player should never create two mutes.' },
);

test(
  'Pending reports have a firm limit',
  () => {
    const { book, r } = make();
    for (let i = 1; i <= 24; i++) expect(r.report('A', post(i))).toBe(true);
    expect(r.report('A', post(30))).toBe(false);
    expect(book.reports).toHaveLength(24);
    r.resolve('Owner', 1, 'dismiss');
    expect(r.report('A', post(30))).toBe(true);
  },
  { hint: 'Apply the limit to pending reports. Reviewing one frees a spot.' },
);
