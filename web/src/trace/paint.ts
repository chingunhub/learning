import type { PaintCommand, TraceLog } from '../../../shared/trace';

export function callText(p?: PaintCommand) {
  if (!p) return 'No drawing';
  if (p.kind === 'size') return 'Resize to ' + p.w + ' × ' + p.h;
  return p.kind + '(' + [p.x, p.y, p.w, p.h].map((x) => Number(x.toFixed(2))).join(', ') + ')';
}

export function paintLabel(p?: PaintCommand) {
  if (!p) return 'No drawing';
  return callText(p) + (p.kind === 'fillRect' ? ' ' + p.ink + (p.alpha < 1 ? ' α ' + p.alpha : '') : '');
}

/** Each call belongs to the first recorded statement that made it visible.
 * A single statement can issue more than one command, such as inside a
 * library function whose body is outside the learner's current focus. */
export function paintSteps(log: TraceLog) {
  const visits: number[] = [];
  const at: number[] = [];
  log.steps.forEach((step, index) => {
    const n = step.drawn || 0;
    if (n <= at.length) return;
    visits.push(index);
    while (at.length < n) at.push(index);
  });
  return { visits, at };
}

export function canvasSize(commands: PaintCommand[], to: number) {
  for (let i = to - 1; i >= 0; i--) {
    const command = commands[i];
    if (command.kind === 'size') return { w: command.w, h: command.h, start: i + 1 };
  }
  return { w: 300, h: 150, start: 0 };
}

/** The latest rectangle covering the centre of a pixel. A clear counts,
 * and resetting a dimension discards the previous pixels. */
export function commandAt(commands: PaintCommand[], to: number, x: number, y: number) {
  for (let i = to - 1; i >= 0; i--) {
    const p = commands[i];
    if (p.kind === 'size') return;
    if (p.kind === 'fillRect' && p.alpha === 0) continue;
    const x2 = p.x + p.w,
      y2 = p.y + p.h;
    if (
      x + 0.5 >= Math.min(p.x, x2) &&
      x + 0.5 < Math.max(p.x, x2) &&
      y + 0.5 >= Math.min(p.y, y2) &&
      y + 0.5 < Math.max(p.y, y2)
    )
      return i;
  }
}
