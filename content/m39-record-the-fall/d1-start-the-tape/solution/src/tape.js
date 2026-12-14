export function newTape(start) {
  return { start: structuredClone(start), frames: 0, events: [] };
}

export function write(tape, key) {
  tape.frames++;
  if (key !== null) tape.events.push({ frame: tape.frames, key });
}
