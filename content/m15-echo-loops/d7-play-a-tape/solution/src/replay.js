import { makeWorld, stepWorld } from './world.js';

export function commandsAt(tapes, beat, live) {
  return [...tapes.map((tape) => tape[beat] ?? '.'), live];
}

export function replay(room, tapes, track) {
  let world = makeWorld(room, tapes.length);
  for (let beat = 0; beat < track.length && !world.won; beat++) {
    world = stepWorld(room, world, commandsAt(tapes, beat, track[beat]));
  }
  return world;
}
