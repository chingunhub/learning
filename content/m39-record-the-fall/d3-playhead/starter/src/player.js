import { drive } from './drive.js';
import { makeWorld } from './rules.js';

export function player(tape) {
  let world = makeWorld(tape.start);
  let frame = 0;
  let index = 0;

  return function seek(request) {
    // TODO Clamp the destination. Rebuild on rewind, then visit every intervening frame.
    return world;
  };
}
