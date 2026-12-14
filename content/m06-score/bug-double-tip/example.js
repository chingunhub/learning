import { clearScore } from './src/score.js';

const chain = 3;
const single = clearScore(1, chain) - clearScore(1, 0);
const double = clearScore(2, chain) - clearScore(2, 0);
console.log([single, double, clearScore(0, chain)]);
