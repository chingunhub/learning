import { createDuel, finishRound } from './src/duel.js';

// Last round. Try returning null instead of a plan.
const duel = createDuel(73, 1);
const direct = () => ({ moves: ['drop'] });
if (duel) {
  const result = finishRound(duel, direct);
  console.log(duel.round, result);
}
