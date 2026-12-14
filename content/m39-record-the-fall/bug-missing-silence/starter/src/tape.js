export function newTape(start) {
  return { start: structuredClone(start), frames: 0, events: [] };
}

export function write(tape, key) {
  if (key !== null) {
    tape.frames++;
    tape.events.push({ frame: tape.frames, key });
  }
}
