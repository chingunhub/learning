import { clearScore } from '../src/score.js';
import { expect } from 'expect';

test(
  'Report · A double gets two bonuses',
  () => {
    const chain = 3;
    const single = clearScore(1, chain) - clearScore(1, 0);
    const double = clearScore(2, chain) - clearScore(2, 0);
    expect([single, double, clearScore(0, chain)]).toEqual([150, 150, 0]);
  },
  { hint: 'Subtract the base score first. What quantities does the remaining amount depend on?' },
);
