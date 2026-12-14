import { drive } from './drive.js';
import { makeWorld } from './rules.js';

export function player(tape) {
  let world = makeWorld(tape.start);
  let frame = 0;
  let index = 0;

  return function seek(request) {
    const target = Math.min(tape.frames, Math.max(0, Math.floor(request)));
    if (target < frame) {
      world = makeWorld(tape.start);
      frame = 0;
      index = 0;
    }
    while (frame < target) {
      frame++;
      const event = tape.events[index];
      if (event?.frame === frame) {
        drive(world, event.key);
        index++;
      } else {
        drive(world, null);
      }
    }
    return world;
  };
}
