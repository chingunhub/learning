import { taskStart, type TaskItem, type Curriculum } from './content.js';
import type { ReviewAttempt } from './progress.js';
import type { Files } from './runner.js';

/** The editor, preview, grader and mentor must all see the same review.
 * Read-only files always come from the current curriculum. */
export function reviewCopy(
  cur: Curriculum,
  task: TaskItem,
  attempt: ReviewAttempt,
  readonlyPaths: (task: TaskItem) => string[],
  incoming: Files = {},
) {
  const ro = new Set(readonlyPaths(task));
  const files = { ...taskStart(cur, task) };
  for (const path of Object.keys(files)) {
    if (ro.has(path)) continue;
    if (typeof attempt.files[path] === 'string') files[path] = attempt.files[path];
    if (typeof incoming[path] === 'string') files[path] = incoming[path];
  }
  return files;
}
