import { playInputs, readTurn, seededGame } from './turn.js';

export function createDuel(seed, limit = 12) {
  // TODO: Create two fresh games with private random streams starting from the same seed.
  return { human: null, cpu: null, round: 0, limit, winner: null };
}

export function finishRound(duel, decide) {
  // TODO: Lock the human piece, give the CPU its turn, and referee this pair of landings.
  return duel.winner;
}
