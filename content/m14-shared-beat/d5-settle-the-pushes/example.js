import { resolve } from './src/resolve.js';

// Two crates want the same space. Reverse the plans.
const state = { actors: [0, 4], crates: [1, 3] };
const plans = [
  { from: 0, to: 1, push: { from: 1, to: 2 } },
  { from: 4, to: 3, push: { from: 3, to: 2 } },
];
const next = resolve(state, plans);
console.log(next);
