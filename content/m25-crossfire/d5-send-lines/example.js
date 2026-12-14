import { power } from './src/power.js';

// Compare two identical spins with different chain lengths.
const note = { rows: 2, spin: 'full', combo: 4, chain: 1, broke: 0 };
console.log(power(note));
note.chain = 4;
console.log(power(note));
