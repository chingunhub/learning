import { finish, goals, progress } from './src/goals.js';

const results = [];
for (const lines of [38, 40, 42]) {
  const run = { lines, over: false, ms: 50000 };
  const bar = progress(goals.sprint, run);
  const banner = finish(goals.sprint, run);
  results.push([bar, banner]);
}
console.log(results);
