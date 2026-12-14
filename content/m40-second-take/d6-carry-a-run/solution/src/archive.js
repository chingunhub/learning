import { KEYS, LIMIT, validStart } from './rules.js';

export function pack(tape) {
  const { start, frames, events } = tape;
  const inputs = events.map(({ frame, key }) => [frame, key]);
  return JSON.stringify({ version: 1, start, frames, inputs });
}

export function unpack(text) {
  if (typeof text !== 'string' || text.length > 100000) return null;
  try {
    const { version, start, frames, inputs } = JSON.parse(text);
    if (version !== 1 || !validStart(start)) return null;
    if (!Number.isInteger(frames) || frames < 0 || frames > LIMIT) return null;
    if (!Array.isArray(inputs) || inputs.length > frames) return null;
    const events = [];
    let previous = 0;
    for (const pair of inputs) {
      if (!Array.isArray(pair) || pair.length !== 2) return null;
      const [frame, key] = pair;
      if (!Number.isInteger(frame) || frame <= previous || frame > frames || !KEYS.includes(key)) return null;
      events.push({ frame, key });
      previous = frame;
    }
    const p = start.puzzle;
    const puzzle = p ? { rows: p.rows, queue: p.queue, goal: p.goal } : null;
    const clean = { seed: start.seed, puzzle };
    if (start.rounds !== undefined) clean.rounds = start.rounds;
    return { start: clean, frames, events };
  } catch {
    return null;
  }
}
