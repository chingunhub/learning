import { command, letGo } from './field.js';
import { press } from './zone.js';
import { schedule, tempo } from './rhythm.js';

export function forget(seat) {
  seat.program = null;
  seat.version++;
}

export function control(seat, human) {
  letGo(seat.game);
  forget(seat);
  seat.human = human;
  seat.commandQueue = [];
  seat.tactic = null;
}

export function arm(seat, pick, ms, roll) {
  if (seat.human || seat.game.over || seat.program || !pick?.moves?.length) return false;
  if (!['drop', 'release'].includes(pick.moves.at(-1))) return false;
  const duration = tempo(seat.pps, pick.style, roll);
  seat.program = { pick, steps: schedule(pick.moves, ms, duration), index: 0 };
  return true;
}

export function drive(seat, ms) {
  if (seat.human || !seat.program || seat.game.over) return;
  const p = seat.program;
  while (p.index < p.steps.length && p.steps[p.index].at <= ms) {
    const { key } = p.steps[p.index++];
    if (key === 'activate') {
      if (!seat.zone.quarters) press(seat, ms);
      continue;
    }
    if (key === 'release') {
      if (seat.zone.quarters) press(seat, ms);
      forget(seat);
      return null;
    }
    const result = command(seat.game, key);
    if (!result) {
      forget(seat);
      if (seat.game.over) return null;
      return;
    }
    if (key === 'drop') {
      seat.tactic = p.pick.intent ?? null;
      seat.last = p.pick;
      forget(seat);
      return result;
    }
  }
}
