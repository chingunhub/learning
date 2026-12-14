import { compare } from './src/evidenceRun.js';

// Which bot wins more seeds? Which one gets more spins?
const pairs = [
  [{ spins: 2 }, { spins: 3 }],
  [{ spins: 5 }, { spins: 6 }],
  [{ spins: 9 }, { spins: 0 }],
];
console.log(compare(pairs, 'spins'));
