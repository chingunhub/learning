import { readTurn, seededGame, playInputs } from '../cpu/turn.js';
import { isEmptyGrid } from '../engine/grid.js';
import { choose } from './choose.js';

export function entrant(face, seed) {
  return {
    face,
    game: seededGame(seed),
    placed: 0,
    tactic: null,
    last: null,
    out: false,
    bestCombo: 0,
    bestChain: 0,
    spins: 0,
    quads: 0,
    perfects: 0,
  };
}

export function tick(run, decide = choose) {
  if (run.out) return false;
  const g = run.game;
  const view = {
    ...readTurn(g),
    next: g.queue.slice(0, 6),
    chain: g.backToBack,
    combo: g.combo,
    placed: run.placed,
    tactic: run.tactic ? { ...run.tactic } : null,
  };
  const decision = decide(view, run.face);
  const lines = g.lines;
  const spins = g.spins;
  if (!decision || !playInputs(g, decision.moves)) {
    run.out = true;
    return false;
  }
  run.placed++;
  run.tactic = decision.intent ?? null;
  run.last = decision;
  const cleared = g.lines - lines;
  if (cleared && g.spins > spins) run.spins++;
  if (cleared === 4) run.quads++;
  if (cleared && isEmptyGrid(g.grid)) run.perfects++;
  run.bestCombo = Math.max(run.bestCombo, g.combo);
  run.bestChain = Math.max(run.bestChain, g.backToBack);
  run.out = g.over;
  return true;
}

export function order(entries, metric = 'score') {
  const value = (entry) => (metric === 'score' ? entry.game.score : entry[metric]);
  return [...entries].sort(
    (a, b) =>
      Number(a.out) - Number(b.out) ||
      value(b) - value(a) ||
      b.game.score - a.game.score ||
      b.game.lines - a.game.lines,
  );
}
