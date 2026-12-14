import { pitch, score } from './src/motif.js';

// Keep the event but switch off the perfect clear.
const note = {
  combo: 2, chain: 4, broke: 0, lost: 0,
  rows: 4, perfect: true, spin: 'none',
};
const phrase = score(note);
console.log(pitch(12), phrase?.map(tone => tone.hz));
