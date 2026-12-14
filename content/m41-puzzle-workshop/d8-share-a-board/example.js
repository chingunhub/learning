import { rowCode, readCode, share } from './src/code.js';

const code = 'BF1:P:I:00000000000000p3';
console.log(rowCode('#.........'), rowCode('.........#'));
const puzzle = readCode(code);
console.log(puzzle?.rows.at(-1), puzzle && share(puzzle));
