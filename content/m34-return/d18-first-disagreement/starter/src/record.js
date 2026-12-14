import { round, advance, tickMs } from './round.js';
import { letGo } from '../modes/field.js';

export function record(room, seed) {
  const tape = { seed, rule: room.rule, ticks: 0, actions: [] };
  const resets = new Set();
  function lost(index) {
    // TODO: Remember a release before the next tick.
  }
  function write(tick, keys) {
    // TODO: Keep the clock on every tick, store only keys or releases.
  }
  return { lost, write, read: () => structuredClone(tape) };
}

export function watch(tape, omit = -1) {
  const room = { rule: tape.rule, players: [{ id: 'A' }, { id: 'B' }] };
  let world = round(room, tape.seed);
  let index = 0;

  return function seek(tick) {
    // TODO: Clamp time. Restart on rewind and replay the intervening ticks.
    // Keep release events even on the entry whose keys you skip.
    return world;
  };
}
