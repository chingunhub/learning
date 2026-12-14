import { share } from './code.js';
import { judge } from './judge.js';
import { player } from './player.js';

export function bestRun(puzzle, saved, attempt) {
  // TODO Verify both runs against this puzzle. Keep an independent copy of the faster win.
  return null;
}

export function race(ghost) {
  // TODO Build one reader and calculate the ghost's finish once.
  return function at(frame, liveFinish) {
    // TODO Compare only finishes that have happened. Return both the ghost world and the verdict.
    return { ghost: null, winner: null };
  };
}
