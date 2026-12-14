import { goals, finish, progress } from './src/goals.js';

// A clear crosses the finish line at exactly two minutes.
const run = { lines: 41, ms: 120000, over: false };
for (const rule of [goals.sprint, goals.blitz, goals.free]) {
  console.log(finish(rule, run), progress(rule, run));
}
