// Use milliseconds inside the game. Formatting belongs to the clock face.
export const goals = {
  sprint: { lines: 40 },
  blitz: { ms: 120000 },
  marathon: { lines: 150 },
  free: {},
};

export function finish(rule, run) {
  if (rule.lines && run.lines >= rule.lines) return 'goal';
  if (rule.ms && run.ms >= rule.ms) return 'time';
  return run.over ? 'out' : null;
}

export function progress(rule, run) {
  let fraction = 0;
  if (rule.lines) fraction = run.lines / rule.lines;
  else if (rule.ms) fraction = run.ms / rule.ms;
  return Math.max(0, Math.min(1, fraction));
}
