import { spend } from './src/bucket.js';

let balance = { at: 0, credit: 0 };
const waits = [];
for (const now of [500, 1000, 1500]) {
  const result = spend(balance, now);
  waits.push(result.wait);
  balance = result.bucket;
}
console.log(waits);
