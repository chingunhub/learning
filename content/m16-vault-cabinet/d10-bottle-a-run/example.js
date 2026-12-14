import { encodeReplay, loadReplay } from './src/codec.js';

// Reuse the same recording with a different level ID.
const level = { id: 'tiny', rows: ['@.E'], limit: 4, slots: 1 };
const text = encodeReplay('tiny', { track: 'RR', tapes: [] });
console.log(text);
const restored = loadReplay(level, text);
console.log(restored?.world.won);
console.log(loadReplay({ ...level, id: 'other' }, text));
