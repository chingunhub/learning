import { makeWorld } from './rules.js';
import { routes } from './routes.js';
import { hit } from './judge.js';

export function solve(puzzle, budget) {
  const start = makeWorld({ seed: 0, puzzle });
  let used = 0;

  function visit(grid, index) {
    if (used >= budget) return 'limit';
    used++;
    const choices = routes(grid, puzzle.queue[index]);
    for (const choice of choices) {
      if (index === puzzle.queue.length - 1) {
        if (hit(puzzle.goal, choice.note)) return choice.path;
      } else {
        const rest = visit(choice.after, index + 1);
        if (rest === 'limit') return 'limit';
        if (rest !== null) return choice.path + rest;
      }
    }
    return null;
  }

  const answer = visit(start.game.grid, 0);
  const status = answer === null ? 'impossible' : answer === 'limit' ? 'limit' : 'solved';
  return { status, path: status === 'solved' ? answer : '', used };
}
