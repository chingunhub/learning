import { expect } from 'expect';
import * as subject from '../src/mood.js';
const testNote = {
  rows: 0,
  spin: 'none',
  perfect: false,
  clutch: false,
  broke: 0,
  lost: 0,
  combo: 0,
  chain: 0,
};
function check(who, fields, mood, ms) {
  const note = Object.freeze({ ...testNote, ...fields });
  expect(subject.react(who, note, 0)).toBe(mood);
  expect(subject.react(who, note, ms - 1)).toBe(mood);
  expect(subject.react(who, note, ms)).toBe('idle');
}

test(
  'Perfect takes priority even over a clutch and a broken chain',
  () => {
    const n = { rows: 2, perfect: true, clutch: true, broke: 12 };
    check('perfect', n, 'bliss', 1600);
    check('speed', n, 'win', 1600);
  },
  { hint: 'Choose the empty-well reaction before anything else.' },
);

test(
  'The same escape can look like relief or confidence',
  () => {
    check('counter', { clutch: true, rows: 4 }, 'smug', 1300);
    check('adaptive', { clutch: true, lost: 3 }, 'relief', 1300);
  },
  { hint: 'Look at both the clutch flag and the selected character.' },
);

test(
  'A long lost streak matters to Speed',
  () => {
    check('speed', { broke: 3 }, 'rage', 1100);
    check('speed', { lost: 5 }, 'rage', 1100);
    check('master', { broke: 6, spin: 'full' }, 'stun', 1100);
  },
  { hint: 'The broken chain and lost combo can each trigger a reaction.' },
);

test(
  'Each specialist notices their own opportunity',
  () => {
    check('master', { spin: 'mini' }, 'laugh', 1000);
    check('speed', { chain: 6 }, 'smug', 900);
    check('wide', { combo: 4 }, 'hype', 900);
    check('stacker', { rows: 4 }, 'bliss', 900);
    check('adaptive', { rows: 4 }, 'hype', 600);
  },
  { hint: 'Only the first matching row supplies the expiry time.' },
);

test(
  'Quiet and missing events have short memories',
  () => {
    check('perfect', { broke: 2 }, 'focus', 240);
    expect(subject.react('master', null, 90)).toBe('idle');
    expect(subject.react('wide', { ...testNote, combo: 12 }, -1)).toBe('idle');
  },
  { hint: 'Use a guard before reading a missing event.' },
);
