// Apply the original controls, including key releases. Preserve an input
// arriving on the very same tick as an automatic lock for the new piece.
import { act } from './field.js';
import { press } from './zone.js';
import { snapshot } from './snapshot.js';
import { coach } from './tactics.js';

export function humanTurn(seat, ms, dt, key) {
  if (key) seat.commandQueue.push(key);
  const note = act(seat.game, null, dt, !!seat.zone.quarters);
  if (note || seat.game.over) return note;
  const input = seat.commandQueue.shift();
  if (!input) return;
  if (input === 'v') {
    if (seat.useZone && press(seat, ms) && seat.release) return null;
    return;
  }
  const action = act(seat.game, input);
  if (action || seat.game.over) return action;
}

export function think(seat) {
  return coach(snapshot(seat), seat.face);
}

export function opposite(seats, i) {
  return 1 - i;
}
