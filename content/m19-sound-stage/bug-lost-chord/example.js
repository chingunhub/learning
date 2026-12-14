import { score } from './src/motif.js';

const event = {
  combo: 1, chain: 1, lost: 0, broke: 0,
  rows: 4, perfect: false, spin: 'none',
};
const regular = score(event);
const perfect = score({ ...event, perfect: true });
console.log([regular.length, perfect.length]);
