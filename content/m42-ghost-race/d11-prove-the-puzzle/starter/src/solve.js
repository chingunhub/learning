import { makeWorld } from './rules.js';
import { routes } from './routes.js';
import { hit } from './judge.js';

export function solve(puzzle, budget) {
  const start = makeWorld({ seed: 0, puzzle });
  let used = 0;

  function visit(grid, index) {
    // TODO Spend one expansion, try legal landings and keep the distinction between a dead end and a limit.
    return null;
  }

  const answer = visit(start.game.grid, 0);
  // TODO Report the status, the winning path if there is one, and the expansions spent.
  return { status: 'limit', path: '', used };
}
