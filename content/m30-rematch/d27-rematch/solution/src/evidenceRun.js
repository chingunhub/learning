import { entrant, tick } from './contest.js';
import { turnOptions } from '../cpu/options.js';
import { readTurn } from '../cpu/turn.js';
import { trace } from './evidence.js';

export function pair(face, seed) {
  return [0, 1].map(() => ({
    ...entrant(face, seed),
    full: 0,
    doubles: 0,
    triples: 0,
  }));
}

export function sample(run, decide) {
  if (run.out) return null;
  const before = readTurn(run.game);
  const lines = run.game.lines;
  if (!tick(run, decide)) return null;
  const moves = run.last.moves;
  const held = moves[0] === 'hold';
  const branch = turnOptions(before)[Number(held)];
  const proof = trace(before.grid, branch.piece, moves.slice(Number(held)));
  const cleared = run.game.lines - lines;
  if (cleared && proof?.spin === 'full') {
    run.full++;
    if (proof.piece.type === 'T' && cleared === 2) run.doubles++;
    if (proof.piece.type === 'T' && cleared === 3) run.triples++;
  }
  return { before, moves: moves.slice(), cleared, spin: proof?.spin };
}

export function compare(pairs, key) {
  let wins = 0,
    losses = 0,
    draws = 0,
    before = 0,
    after = 0;
  for (const [a, b] of pairs) {
    before += a[key];
    after += b[key];
    if (b[key] > a[key]) wins++;
    else if (b[key] < a[key]) losses++;
    else draws++;
  }
  return { wins, losses, draws, before, after };
}
