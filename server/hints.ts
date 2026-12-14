import type { TaskItem } from './content.js';
import type { ItemProgress } from './progress.js';

type Task = Pick<TaskItem, 'hints' | 'hintTitles'>;
type RecordOfHints = Pick<ItemProgress, 'hintsShown' | 'hintOrder'>;

/** Before hints were selectable the first N hints were the only possible set. */
export function openedHints(task: Task, progress?: RecordOfHints) {
  const limit = task.hints.length;
  const opened =
    progress?.hintOrder ?? Array.from({ length: Math.min(limit, progress?.hintsShown ?? 0) }, (_, i) => i);
  return [...new Set(opened.filter((index) => Number.isInteger(index) && index >= 0 && index < limit))];
}
export function hintState(task: Task, progress?: RecordOfHints) {
  const hintOrder = openedHints(task, progress);
  return {
    hintTitles: task.hintTitles,
    hintCount: task.hints.length,
    hintOrder,
    hints: hintOrder.map((index) => task.hints[index]),
  };
}

/** Numbered debugging clues build on one another. A titled symptom can
 * be investigated on its own. Reopening the same clue is idempotent. */
export function openHint(task: Task, progress: RecordOfHints, requested?: unknown) {
  const order = openedHints(task, progress);
  const next = task.hints.findIndex((_, i) => !order.includes(i));
  const index = requested === undefined ? next : requested;
  if (requested === undefined && next === -1) return { changed: false, index: -1 };
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= task.hints.length)
    return null;
  if (order.includes(index)) return { changed: false, index };
  if (!task.hintTitles && index !== next) return null;
  progress.hintOrder = [...order, index];
  progress.hintsShown = progress.hintOrder.length;
  return { changed: true, index };
}
