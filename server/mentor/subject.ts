import type { Files } from '../runner.js';
import type { Curriculum, Item, TaskItem } from '../content.js';
import {
  getProgress,
  saveProgress,
  type ReviewAttempt,
  type Progress,
  type ItemProgress,
} from '../progress.js';
import { reviewKey } from '../../shared/review-key.js';
import { reviewCopy } from '../review-copy.js';
import type { MentorDeps } from './tools.js';

/** A separate conversation for one recall, including its own reference gate.
 * Keep the workspace name because it determines which files are read-only. */
export function recallSubject(task: TaskItem, attempt: ReviewAttempt): TaskItem {
  return { ...task, key: reviewKey(task.key, attempt.cycle), reviewOf: task.key };
}
export function findSubject(cur: Curriculum, key: string, progress?: Progress): Item | undefined {
  const task = cur.byKey.get(key);
  if (task) return task;
  const match = /^recall\/\d+\/(m\d+\/[\w-]+)$/.exec(key);
  if (!match) return;
  const target = cur.byKey.get(match[1]);
  if (!target || target.kind === 'lesson') return;
  const p = progress ?? getProgress();
  const attempt = p.review.attempts?.[target.key];
  if (!attempt || p.items[target.key]?.status !== 'passed' || reviewKey(target.key, attempt.cycle) !== key)
    return;
  return recallSubject(target, attempt);
}

export function recallAttempt(task: TaskItem, p = getProgress()) {
  if (!task.reviewOf) return;
  const attempt = p.review.attempts?.[task.reviewOf];
  if (attempt && task.key === reviewKey(task.reviewOf, attempt.cycle)) return attempt;
}

export function subjectProgress(item: Item, p = getProgress()): ItemProgress | undefined {
  return item.kind !== 'lesson' && item.reviewOf ? recallAttempt(item, p) : p.items[item.key];
}

export function subjectFiles(deps: MentorDeps, task: TaskItem, progress?: Progress): Files {
  if (!task.reviewOf) return deps.taskFiles(task);
  const attempt = recallAttempt(task, progress);
  if (!attempt) return {};
  return reviewCopy(deps.curriculum(), task, attempt, deps.readonlyPaths);
}

export function threadScope(item: Item) {
  return item.kind !== 'lesson' && item.workspace && !item.reviewOf ? 'project-' + item.workspace : item.key;
}

/** Opening a panel, writing a draft or failing to reach a provider is free
 * practice. Only a delivered reply before the first grade counts as help. */
export function markSupport(item: Item) {
  if (item.kind === 'lesson' || !item.reviewOf) return;
  const attempt = recallAttempt(item);
  if (!attempt || attempt.attempts || attempt.coached) return;
  attempt.coached = true;
  saveProgress();
}
