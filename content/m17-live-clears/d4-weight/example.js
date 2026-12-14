import { strength, offset } from './src/impact.js';

// How much recoil survives the first 60 milliseconds?
const rows = 16;
for (const age of [0, 60, 180]) {
  console.log(age, offset(rows, age));
}
console.log('Reduced motion', offset(rows, 60, true));
