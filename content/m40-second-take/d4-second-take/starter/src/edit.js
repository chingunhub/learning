// A take is a new recording. Its parent must stay safe to play.
export function branch(tape, frame) {
  // TODO Keep the prefix ending at frame, including an event exactly on the cut.
  return structuredClone(tape);
}

export function replaceKey(tape, frame, key) {
  // TODO Edit only one frame on a copy. A null key erases the event, never the time.
  return structuredClone(tape);
}
