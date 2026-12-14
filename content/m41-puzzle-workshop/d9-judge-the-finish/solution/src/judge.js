import { player } from './player.js';

export function hit(goal, note) {
  if (!(note?.rows > 0)) return false;
  if (goal === 'perfect') return note.perfect === true;
  return goal === 'spin' && note.type === 'T' && note.spin === 'full';
}

export function judge(tape) {
  const puzzle = tape.start.puzzle;
  if (!puzzle) return null;
  const seek = player(tape);
  for (let frame = 1; frame <= tape.frames; frame++) {
    const world = seek(frame);
    if (world.locks === puzzle.queue.length) {
      return hit(puzzle.goal, world.last) ? frame : null;
    }
  }
  return null;
}
