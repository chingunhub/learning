import { expect } from 'expect';
import * as subject from '../src/stickers.js';
const { body, cast, suggestion } = subject;

test(
  'All seven known IDs survive with no replacement art',
  () => {
    expect(cast.map((e) => e.id)).toEqual([
      'nice',
      'empty',
      'fast',
      'close',
      'chain',
      'again',
      'gg',
    ]);
    for (const { id } of cast) {
      const p = { type: 'sticker', id, label: 'other', url: 'other', from: 'other', text: 'other' };
      const clean = body(p);
      expect(clean).toEqual({ type: 'sticker', id });
      expect(clean).not.toBe(p);
    }
  },
  { hint: 'Read the local table. Return a new body containing only the ID and its tag.' },
);

test(
  'Keep the text path and reject unknown variants',
  () => {
    expect(body({ type: 'text', text: ' Hi   🧊 ', id: 'gg' })).toEqual({
      type: 'text',
      text: 'Hi 🧊',
    });
    for (const p of [
      undefined,
      null,
      0,
      [],
      'gg',
      { type: 'text', text: '' },
      { type: 'photo', id: 'gg' },
      { type: 'sticker', id: 'GG' },
      { type: 'sticker', id: 0 },
      { type: 'sticker', id: 'toString' },
    ])
      expect(body(p)).toBeNull();
  },
  { hint: 'Validate the tag, then use the old cleaner or require a real entry in cast.' },
);

test(
  'The most distinctive move wins a tie',
  () => {
    const turn = { perfect: true, spin: 'full', combo: 8, pps: 4, winner: true };
    expect(suggestion(turn)).toBe('empty');
    expect(suggestion({ ...turn, perfect: false })).toBe('nice');
    expect(suggestion({ spin: 'mini', combo: 6 })).toBe('nice');
    expect(suggestion({ spin: 'none', combo: 4, pps: 3 })).toBe('chain');
    expect(suggestion({ combo: 3, pps: 3, winner: true })).toBe('fast');
  },
  { hint: 'Use the order in the brief. Both thresholds include equality.' },
);

test(
  'A quiet game can still have a reply',
  () => {
    expect(suggestion({ winner: true })).toBe('gg');
    expect(suggestion({ winner: false, pps: 2.99, combo: 3 })).toBe('close');
    expect(suggestion({ spin: 'none' })).toBe('close');
  },
  {
    hint: 'Handle missing fields and the spin label none without treating them as an achievement.',
  },
);
