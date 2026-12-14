import { round, advance, tickMs } from './round.js';
import { letGo } from '../modes/field.js';

export function record(room, seed) {
  const tape = { seed, rule: room.rule, ticks: 0, actions: [] };
  const resets = new Set();
  function lost(index) {
    resets.add(index);
  }
  function write(tick, keys) {
    tape.ticks = tick;
    if (resets.size || keys.some(Boolean)) {
      tape.actions.push({ tick, keys: keys.map((k) => k ?? null), resets: [...resets] });
    }
    resets.clear();
  }
  return { lost, write, read: () => structuredClone(tape) };
}

export function watch(tape, omit = -1) {
  const room = { rule: tape.rule, players: [{ id: 'A' }, { id: 'B' }] };
  let world = round(room, tape.seed);
  let index = 0;

  return function seek(tick) {
    const end = Math.min(tape.ticks, Math.max(0, Math.floor(tick)));
    if (end < world.ticks) {
      world = round(room, tape.seed);
      index = 0;
    }
    while (world.ticks < end && !world.match.outcome) {
      const entry = tape.actions[index];
      let inputs = [];
      if (entry?.tick === world.ticks + 1) {
        for (const i of entry.resets) {
          const seat = world.match.seats[i];
          letGo(seat.game);
          seat.commandQueue = [];
        }
        if (index !== omit) inputs = entry.keys;
        index++;
      }
      advance(world, tickMs, () => inputs);
    }
    return world;
  };
}
