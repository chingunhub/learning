import { finish, goals, progress } from '../src/goals.js';
import { expect } from 'expect';

test(
  'Report · Sprint past the finish',
  () => {
    const results = [];
    for (const lines of [38, 40, 42]) {
      const run = { lines, over: false, ms: 50000 };
      const bar = progress(goals.sprint, run);
      const banner = finish(goals.sprint, run);
      results.push([bar, banner]);
    }
    expect(results).toEqual([
      [0.95, null],
      [1, 'goal'],
      [1, 'goal'],
    ]);
  },
  { hint: 'Compare the two functions on the same run at 42 lines.' },
);
