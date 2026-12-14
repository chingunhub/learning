import { entrant, tick } from './contest.js';
import { turnOptions } from '../cpu/options.js';
import { readTurn } from '../cpu/turn.js';
import { trace } from './evidence.js';

export function pair(face, seed) {
  // TODO: Two separate games. Each gets spin counters of its own.
  return [];
}

export function sample(run, decide) {
  // TODO: Play once. Trace what actually happened and return a replay record.
  return null;
}

export function compare(pairs, key) {
  // TODO: Compare within each pair and total each column.
  return { wins: 0, losses: 0, draws: 0, before: 0, after: 0 };
}
