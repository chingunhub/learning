import { measure } from './src/features.js';

const steps = [
  [null, null, 'T'],
  [null, 'T', 'T'],
];
const mirror = steps.map(row => [...row].reverse());
const a = measure(steps);
const b = measure(mirror);
console.log([a.bumpiness, b.bumpiness]);
