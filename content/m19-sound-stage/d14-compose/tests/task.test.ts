import { expect } from 'expect';
import * as subject from '../src/director.js';
const blank = Object.freeze({ marks: Object.freeze([]), title: '' });
const note = (fields = {}) =>
  Object.freeze({
    spin: 'none',
    type: 'T',
    rows: 0,
    broke: 0,
    clutch: false,
    perfect: false,
    ...fields,
  });
const title = (fields) => subject.advance(blank, 0, note(fields)).title;

test(
  'The previous pictures age before the new one arrives',
  () => {
    const a = note({ perfect: true });
    const b = note();
    const input = Object.freeze({
      marks: Object.freeze([Object.freeze({ note: a, age: 200 })]),
      title: 'Perfect clear',
    });
    const out = subject.advance(input, 200, b);
    expect(out.marks).toEqual([
      { note: a, age: 400 },
      { note: b, age: 0 },
    ]);
    expect(out.title).toBe('Perfect clear');
  },
  { hint: 'Map the old list first. A new landing has spent no time on screen yet.' },
);

test(
  'The caption expires early and the last mark retires at 1600',
  () => {
    const s = subject.advance(blank, 0, note({ rows: 4 }));
    expect(subject.advance(s, 949).title).toBe('Four lines');
    expect(subject.advance(s, 950)).toEqual({
      marks: [{ note: note({ rows: 4 }), age: 950 }],
      title: '',
    });
    expect(subject.advance(s, 1600, null)).toEqual(blank);
  },
  {
    hint: 'The title and the picture have separate deadlines. Recompute the title from eligible marks.',
  },
);

test(
  'A burst of six keeps only the latest four',
  () => {
    let show = blank;
    for (let i = 0; i < 6; i++) show = subject.advance(show, 20, note({ id: i, perfect: i === 0 }));
    expect(show.marks.map((m) => m.note.id)).toEqual([2, 3, 4, 5]);
    expect(show.marks.map((m) => m.age)).toEqual([60, 40, 20, 0]);
    expect(show.title).toBe('');
  },
  { hint: 'Cap the list before choosing a title so an evicted record cannot win.' },
);

test(
  'The stronger caption wins. The newest wins a tie',
  () => {
    let s = subject.advance(blank, 0, note({ type: 'J', spin: 'full' }));
    s = subject.advance(s, 60, note({ type: 'S', spin: 'mini' }));
    s = subject.advance(s, 60, note({ rows: 4 }));
    expect(s.title).toBe('S spin');
    expect(subject.advance(s, 900).title).toBe('Four lines');
  },
  { hint: 'Iterating from the oldest lets an equal priority replace the earlier title.' },
);

test(
  'The words fit beside the well and respect simultaneous wins',
  () => {
    expect(title({ perfect: true, clutch: true, spin: 'full' })).toBe('Perfect clear');
    expect(title({ clutch: true, rows: 4 })).toBe('Clutch');
    expect(title({ broke: 1, rows: 1 })).toBe('Chain break');
    expect(title({ rows: 1 })).toBe('1 line');
    expect(title({ rows: 3 })).toBe('3 lines');
    expect(title({})).toBe('');
  },
  { hint: 'Use exact labels, and check perfect before checking clutch.' },
);
