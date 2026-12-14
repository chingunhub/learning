import { runTrial } from './src/trial.js';

// Give both runs exactly the same decisions.
const straight = () => ({ moves: ['drop'] });
const a = runTrial(12, 3, straight);
const b = runTrial(12, 3, straight);
console.log(a, b);
