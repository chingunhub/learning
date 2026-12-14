import { expect } from 'expect';
import * as subject from '../src/surge.js';
import { seededGame } from '../cpu/turn.js';
import { createPiece } from '../engine/pieces.js';
import { createGrid } from '../engine/grid.js';
import { boardFrom } from '../cpu/scenarios.js';
import { GARBAGE } from '../rivals/counter.js';
const shot = (rows = 0, extra = {}) => ({
  rows,
  spin: 'none',
  type: 'I',
  chain: 0,
  combo: rows ? 1 : 0,
  perfect: false,
  broke: 0,
  lost: 0,
  points: 0,
  cells: [],
  ...extra,
});

const bank = (n, q = 4) =>
  Object.freeze({ bank: Array(n).fill([]), quarters: q, power: 13, bonus: 9000 });

test(
  'Rows, stored power and points have different units',
  () => {
    expect(subject.surge(bank(20))).toEqual({ lines: 20, tier: 5, bonus: 34, total: 47 });
    expect(subject.surge(bank(8, 1))).toEqual({ lines: 8, tier: 2, bonus: 6, total: 19 });
    expect(subject.surge(bank(0, 1))).toEqual({ lines: 0, tier: 0, bonus: 0, total: 13 });
  },
  { hint: 'Use zone.power for the existing attack. Ignore the score in zone.bonus.' },
);

test(
  'Every threshold and the extended ceiling',
  () => {
    for (let n = 0; n <= 26; n++) {
      const result = subject.surge(bank(n, 3));
      expect(result.tier).toBe(Math.min(6, Math.floor(n / 4)));
      expect(result.bonus).toBe(Math.floor(n * 1.25) + Math.max(0, n - 19) * 4);
    }
    expect(subject.surge(bank(26)).bonus).toBe(67);
  },
  { hint: 'Count all six milestones reached. The last seven lines each have a depth reward.' },
);

test(
  'A small cue establishes the root, fifth and octave',
  () => {
    const notes = subject.flourish(0);
    expect(notes).toHaveLength(3);
    expect(notes[0]).toEqual({ at: 0, hz: 165, ms: 300, peak: 0.04, type: 'triangle' });
    expect(notes[1].hz).toBeCloseTo(165 * 2 ** (7 / 12), 5);
    expect(notes[2]).toMatchObject({ at: 160, hz: 330, type: 'sine' });
  },
  { hint: 'Use the number of semitones, not the index, in the exponent.' },
);

test(
  'The longest phrase stays short, higher and tightly spaced',
  () => {
    for (let tier = 0; tier <= 6; tier++) {
      const notes = subject.flourish(tier);
      expect(notes).toHaveLength(tier + 3);
      notes.forEach((n, i) => {
        expect(n.at).toBe(i * (80 - 6 * tier));
        expect(n.ms).toBe(300 + 45 * tier);
        expect(n.peak).toBeCloseTo(0.04 + 0.004 * tier, 6);
        expect(n.hz).toBeCloseTo(165 * 2 ** ([0, 7, 12, 16, 19, 24, 26, 31, 36][i] / 12), 5);
        expect(n.type).toBe(i === 0 ? 'triangle' : 'sine');
      });
    }
  },
  { hint: 'Use the same tier for all the notes in one release. Only the first is a triangle.' },
);
