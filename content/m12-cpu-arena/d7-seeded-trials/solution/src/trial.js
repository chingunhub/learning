import { playInputs, readTurn, seededGame } from './turn.js';

export function runTrial(seed, limit, decide) {
  const game = seededGame(seed);
  let placed = 0;
  let end = 'limit';
  while (placed < limit) {
    const plan = decide(readTurn(game));
    if (plan == null) {
      end = 'no-plan';
      break;
    }
    if (!playInputs(game, plan.moves)) {
      end = game.over ? 'top-out' : 'invalid';
      break;
    }
    placed++;
    if (game.over) {
      end = 'top-out';
      break;
    }
  }
  return { seed, placed, lines: game.lines, end };
}
