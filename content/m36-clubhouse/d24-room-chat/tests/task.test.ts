import { expect } from 'expect';
import * as subject from '../src/text.js';
const { tidy, feed } = subject;
const line = (text) => ({ type: 'text', text });

test(
  'The message is one normalized line of plain text',
  () => {
    expect(tidy('  Cafe\u0301\n  ice \t   🧊 ')).toBe('Café ice 🧊');
    expect(tidy(' <b>GG!</b> ')).toBe('<b>GG!</b>');
    expect(tidy(' Сайхан   тоглолоо! ')).toBe('Сайхан тоглолоо!');
    expect(tidy('  !!!  ')).toBe('!!!');
  },
  {
    hint: 'Normalize first, then collapse whitespace. Keep ordinary punctuation for the plain-text renderer.',
  },
);

test(
  'Count code points and reject empty or disallowed content',
  () => {
    expect(tidy('🧊'.repeat(140))).toBe('🧊'.repeat(140));
    expect(tidy('e\u0301'.repeat(140))).toBe('é'.repeat(140));
    for (const x of [
      '🧊'.repeat(141),
      undefined,
      3,
      {},
      '  ',
      '\t',
      '\u200b',
      '\u0301',
      'bad\u0000',
      'a\u202e',
      'a\u2067',
      'a\ud800',
    ])
      expect(tidy(x)).toBeNull();
  },
  {
    hint: 'Use the string iterator, plus the two supplied tests. Whitespace is handled before checking for remaining controls.',
  },
);

test(
  'A new row gets a name and ID from trusted arguments',
  () => {
    let next = 0;
    const f = feed(2, () => String(++next));
    const msg = line('Hi');
    expect(f.append('A', msg)).toBe('1');
    msg.text = 'Changed';
    expect(f.list()).toEqual([{ id: '1', from: 'A', body: line('Hi') }]);
    const copy = f.list();
    copy[0].body.text = 'other';
    copy.pop();
    expect(f.list()[0].body.text).toBe('Hi');
  },
  { hint: 'Copy validated data on the way in and again on the way out.' },
);

test(
  'Bound each conversation separately and filter by author',
  () => {
    let next = 0;
    const f = feed(3, () => ++next),
      other = feed(3, () => ++next);
    for (const person of ['A', 'B', 'C', 'A']) f.append(person, line('Ready'));
    expect(f.list().map((m) => m.id)).toEqual([2, 3, 4]);
    expect(f.list((from) => from !== 'C').map((m) => m.from)).toEqual(['B', 'A']);
    expect(other.list()).toEqual([]);
  },
  { hint: 'Trim the oldest row after appending. Each feed owns its history.' },
);
