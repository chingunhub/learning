import { playInputs, readTurn, seededGame } from './turn.js';

export function createDuel(seed, limit = 12) {
  return { human: seededGame(seed), cpu: seededGame(seed), round: 0, limit, winner: null };
}

export function finishRound(duel, decide) {
  if (duel.winner !== null) return duel.winner;
  const { human, cpu } = duel;
  if (!human.over) playInputs(human, ['drop']);

  const plan = cpu.over ? null : decide(readTurn(cpu));
  const cpuPlayed = plan != null && playInputs(cpu, plan.moves);
  const cpuLost = !cpuPlayed || cpu.over;
  duel.round++;

  if (human.over && cpuLost) duel.winner = 'draw';
  else if (human.over) duel.winner = 'cpu';
  else if (cpuLost) duel.winner = 'human';
  else if (duel.round >= duel.limit) {
    if (human.lines === cpu.lines) duel.winner = 'draw';
    else duel.winner = human.lines > cpu.lines ? 'human' : 'cpu';
  }
  return duel.winner;
}
