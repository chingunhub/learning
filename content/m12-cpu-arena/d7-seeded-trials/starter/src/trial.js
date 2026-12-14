import { playInputs, readTurn, seededGame } from './turn.js';

export function runTrial(seed, limit, decide) {
  // TODO: Play at most limit successful locks. Give the strategy a fresh visible turn each time.
  return { seed, placed: 0, lines: 0, end: 'limit' };
}
