import { clearScore } from './src/score.js';

// Add one more link to the combo. Which award changes?
const combo = 2;
const double = clearScore(2, combo);
const miss = clearScore(0, combo);
console.log(double, miss);
