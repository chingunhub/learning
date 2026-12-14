import { makeWorld, stepWorld } from './world.js';

export function commandsAt(tapes, beat, live) {
  // TODO: Read this beat from every tape before adding the live command.
  return [live];
}

export function replay(room, tapes, track) {
  // TODO: Rebuild a fresh world from all the recorded beats.
  return makeWorld(room, tapes.length);
}
