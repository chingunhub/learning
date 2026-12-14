export function branch(tape, frame) {
  const next = structuredClone(tape);
  next.frames = Math.max(0, Math.min(Math.floor(frame) + 1, tape.frames));
  next.events = next.events.filter((event) => event.frame <= next.frames);
  return next;
}

export function replaceKey(tape, frame, key) {
  const next = structuredClone(tape);
  if (!Number.isInteger(frame) || frame < 1 || frame > tape.frames) return next;
  next.events = next.events.filter((event) => event.frame !== frame);
  if (key !== null) {
    next.events.push({ frame, key });
    next.events.sort((a, b) => a.frame - b.frame);
  }
  return next;
}
