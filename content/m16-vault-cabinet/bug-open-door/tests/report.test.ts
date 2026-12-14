import { encodeReplay, loadReplay } from '../src/codec.js';
import { expect } from 'expect';

test(
  'Report · The winning tape won’t load',
  () => {
    const level = { id: 'tiny', rows: ['@.E'], limit: 2, slots: 1 };
    const saved = encodeReplay(level.id, { tapes: [], track: 'RR' });
    const finished = loadReplay(level, saved);
    expect(finished?.world.won).toEqual(true);
  },
  { hint: 'Find the first return that stops playback.' },
);
