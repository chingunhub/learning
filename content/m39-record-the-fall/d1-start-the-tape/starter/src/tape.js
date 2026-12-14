// One recording belongs to one starting position.
export function newTape(start) {
  // TODO Give this tape its own copy of start, an empty event list and a frame count.
  return { start, frames: 0, events: [] };
}

// key is one command, or null if the game received nothing on this frame.
export function write(tape, key) {
  // TODO Count every frame. Remember only the commands, using one-based frame numbers.
}
