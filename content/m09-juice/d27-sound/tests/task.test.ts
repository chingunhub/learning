import { expect } from 'expect';
import { SOUNDS } from '../src/config.js';
import * as soundFile from '../src/sound.js';

const note = (over = {}) => ({
  kind: 'landing',
  type: 'T',
  shape: [[1]],
  color: '#5aa9e6',
  row: 10,
  col: 3,
  rows: 0,
  spin: 'none',
  combo: 0,
  chain: 0,
  broke: 0,
  perfect: false,
  points: 0,
  ...over,
});
/** A pretend beep that remembers what it was called with. */
function recorder() {
  const heard = [];
  const beep = (sound) => heard.push(sound);
  beep.heard = heard;
  return beep;
}

// ---------- soundsFor ----------

test('a piece that just lands makes the lock sound', () => {
  expect(soundFile.soundsFor(note())).toEqual(['lock']);
}, { hint: 'Add soundsFor(landing) to src/sound.js and export it. With no rows, no spin and no perfect clear, it returns [\'lock\'].' });

test('one, two or three rows make the clear sound', () => {
  expect([1, 2, 3].map((rows) => soundFile.soundsFor(note({ rows })))).toEqual([['clear'], ['clear'], ['clear']]);
}, { hint: 'rows more than 0, and not 4: [\'clear\'].' });

test('four rows make the quad sound', () => {
  expect(soundFile.soundsFor(note({ rows: 4 }))).toEqual(['quad']);
}, { hint: 'Check for rows === 4 before the check for rows > 0, or the quad is caught by the ordinary clear.' });

test('any spin makes the spin sound, with rows or without', () => {
  expect(soundFile.soundsFor(note({ spin: 'full' }))).toEqual(['spin']);
  expect(soundFile.soundsFor(note({ spin: 'mini', rows: 1 }))).toEqual(['spin']);
  expect(soundFile.soundsFor(note({ spin: 'full', rows: 3 }))).toEqual(['spin']);
}, { hint: 'landing.spin is \'none\', \'mini\' or \'full\'. Anything but \'none\' is a spin, and it comes before the checks on rows.' });

test('a perfect clear beats everything else', () => {
  expect(soundFile.soundsFor(note({ perfect: true, rows: 4 }))).toEqual(['perfect']);
  expect(soundFile.soundsFor(note({ perfect: true, rows: 2, spin: 'full' }))).toEqual(['perfect']);
}, { hint: 'Check landing.perfect first. Only the first row of the table that fits gives the main sound.' });

test('there is always exactly one main sound', () => {
  for (const spin of ['none', 'mini', 'full']) {
    for (const rows of [0, 1, 2, 3, 4]) {
      for (const perfect of [false, true]) {
        expect(soundFile.soundsFor(note({ spin, rows, perfect })).length).toBe(1);
      }
    }
  }
}, { hint: 'Use if / else if / else, so that one landing can never pick two main sounds.' });

test('a landing that ends a chain of 2 or more adds the break sound', () => {
  expect(soundFile.soundsFor(note({ rows: 1, broke: 3 }))).toEqual(['clear', 'break']);
  expect(soundFile.soundsFor(note({ rows: 2, broke: 2 }))).toEqual(['clear', 'break']);
}, { hint: 'After the main sound: if landing.broke >= 2, add \'break\' to the end of the list.' });

test('a chain of 1 was never on show, so it makes no break sound', () => {
  expect(soundFile.soundsFor(note({ rows: 1, broke: 1 }))).toEqual(['clear']);
  expect(soundFile.soundsFor(note({ rows: 1, broke: 0 }))).toEqual(['clear']);
}, { hint: 'The meter only appears from a chain of 2, and the break sound follows the same rule: broke >= 2.' });

test('every name soundsFor can return is in the SOUNDS table', () => {
  const names = new Set();
  for (const spin of ['none', 'full']) for (const rows of [0, 1, 4]) for (const perfect of [false, true]) for (const broke of [0, 5]) {
    for (const name of soundFile.soundsFor(note({ spin, rows, perfect, broke }))) names.add(name);
  }
  expect([...names].sort()).toEqual(Object.keys(SOUNDS).sort());
}, { hint: 'The names are \'lock\', \'clear\', \'quad\', \'spin\', \'perfect\' and \'break\', spelled as they are in SOUNDS.' });

test('soundsFor only reads the note', () => {
  const landing = note({ rows: 2, broke: 4 });
  const before = JSON.stringify(landing);
  soundFile.soundsFor(landing);
  expect(JSON.stringify(landing)).toBe(before);
}, { hint: 'Build a new list to return. Nothing in the landing note changes.' });

// ---------- playEvents ----------

test('playEvents beeps once for an ordinary landing, with the entry from SOUNDS', () => {
  const beep = recorder();
  const played = soundFile.playEvents(beep, [note({ rows: 2 })], false);
  expect(beep.heard).toEqual([SOUNDS.clear]);
  expect(played).toBe(1);
}, { hint: 'Add playEvents(beep, events, muted) and export it. For each name from soundsFor(event), call beep(SOUNDS[name]): the entry, not the name. Return how many times beep was called.' });

test('a landing with two sounds beeps twice, in order', () => {
  const beep = recorder();
  expect(soundFile.playEvents(beep, [note({ rows: 1, broke: 6 })], false)).toBe(2);
  expect(beep.heard).toEqual([SOUNDS.clear, SOUNDS.break]);
}, { hint: 'Loop over every name soundsFor returns, in the order it returns them.' });

test('every landing in the list is played', () => {
  const beep = recorder();
  const events = [note(), note({ rows: 4 }), note({ spin: 'mini', rows: 1 })];
  expect(soundFile.playEvents(beep, events, false)).toBe(3);
  expect(beep.heard).toEqual([SOUNDS.lock, SOUNDS.quad, SOUNDS.spin]);
}, { hint: 'An outer loop over events, and an inner loop over the names for each one.' });

test('events that are not landings are skipped', () => {
  const beep = recorder();
  const events = [{ kind: 'level', level: 3 }, note({ rows: 1 }), { kind: 'something-else' }];
  expect(soundFile.playEvents(beep, events, false)).toBe(1);
  expect(beep.heard).toEqual([SOUNDS.clear]);
}, { hint: 'Only events whose kind is \'landing\' have rows and spin. Skip the rest with continue.' });

test('no events, no sound', () => {
  const beep = recorder();
  expect(soundFile.playEvents(beep, [], false)).toBe(0);
  expect(beep.heard).toEqual([]);
}, { hint: 'Most frames have no events at all. The count starts at 0 and is returned as it is.' });

test('when muted, nothing is played', () => {
  const beep = recorder();
  expect(soundFile.playEvents(beep, [note({ rows: 4, broke: 3 }), note()], true)).toBe(0);
  expect(beep.heard).toEqual([]);
}, { hint: 'Check muted first: if it is true, return 0 before any beep.' });

test('playEvents leaves the list of events alone', () => {
  const events = [note({ rows: 1 }), note()];
  const before = JSON.stringify(events);
  soundFile.playEvents(recorder(), events, false);
  expect(JSON.stringify(events)).toBe(before);
}, { hint: 'The effects read the same list. Read it with a loop and change nothing in it.' });
