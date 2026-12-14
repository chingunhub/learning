import { tidy } from './src/text.js';

// Compare two spellings of the same word.
const a = tidy('  Cafe\u0301  ');
const b = tidy('Café');
console.log(a, b, a === b);
