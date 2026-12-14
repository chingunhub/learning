import { encodeReplay, loadReplay } from './src/codec.js';

const level = { id: 'tiny', rows: ['@.E'], limit: 2, slots: 1 };
const saved = encodeReplay(level.id, { tapes: [], track: 'RR' });
const finished = loadReplay(level, saved);
console.log(finished?.world.won);
