import { start, climb } from './src/climb.js';
import { GARBAGE } from './rivals/counter.js';

// Two grey cells. Do they count as two excavated rows?
const state = start('dig');
const cells = [{ row: 19, color: GARBAGE }, { row: 19, color: GARBAGE }];
if (state) console.log(climb('dig', state, { cells }, 1500));
