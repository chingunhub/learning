import { record, difference } from './src/splits.js';

// A single clear crosses two checkpoints.
const tape = record([], 8, 12, 5600, 2);
const ghost = [{ lines: 10, ms: 5200 }, { lines: 12, ms: 6000 }];
if (tape) console.log(tape, difference(tape, ghost));
