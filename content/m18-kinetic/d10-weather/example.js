import { target, follow, ribbon } from './src/sky.js';

// Use one long frame and two half frames.
const goal = target(5, 8);
const long = follow(0, goal, 80);
const half = follow(0, goal, 40);
const twice = follow(half, goal, 40);
console.log(long, twice, ribbon(0.5, 900, long, 0));
