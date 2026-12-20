import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Curriculum, Item } from './content.js';
import { ROOT } from './paths.js';
import { isBonus } from '../shared/stages.js';
import type { Progress } from './progress.js';

export function appVersion(root: string) {
  const file = join(root, 'installed.json');
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { version: string }).version : null;
}

/**
 * The file a student can choose to send. Every field is picked by name, so saved code can't reach it,
 * and neither can anything added to progress later.
 */
export function exportProgress(course: Curriculum, p: Progress, root = ROOT, now = new Date()) {
  const items = course.modules.flatMap((mod) => mod.items);
  const isDone = (item: Item) =>
    item.kind === 'lesson' ? !!p.lessons[item.key] : p.items[item.key]?.status === 'passed';

  // An item skipped early on, or added to the course later, shouldn't read as the place they stopped.
  const main = course.modules.filter((mod) => !isBonus(mod.stage)).flatMap((mod) => mod.items);
  const extra = course.modules.filter((mod) => isBonus(mod.stage)).flatMap((mod) => mod.items);
  const stages = [...new Set(course.modules.map((mod) => mod.stage))].map((stage) => {
    const own = course.modules.filter((mod) => mod.stage === stage).flatMap((mod) => mod.items);
    return {
      stage,
      bonus: isBonus(stage),
      done: own.filter(isDone).length,
      total: own.length,
      furthest: own.findLast(isDone)?.key ?? null,
      next: own.find((item) => !isDone(item))?.key ?? null,
    };
  });
  const active = course.modules.find((mod) => (mod.hunt && mod.hunt.key === p.lastVisited) || mod.items.some((item) => item.key === p.lastVisited))?.stage;

  const row = (item: Item) => {
    if (item.kind === 'lesson') {
      const lesson = p.lessons[item.key];
      return lesson ? { key: item.key, kind: item.kind, doneAt: lesson.doneAt } : null;
    }
    const task = p.items[item.key];
    if (!task) return null;
    const last = task.lastResult;
    return {
      key: item.key,
      kind: item.kind,
      status: task.status,
      attempts: task.attempts,
      hintsShown: task.hintsShown,
      solutionRevealed: task.solutionRevealed,
      passedAt: task.passedAt,
      lastResult: last && { passed: last.passed, total: last.total, at: last.at },
    };
  };
  const rows = items.map(row).filter((entry) => entry !== null);
  const hunts = course.modules.flatMap(mod=>mod.hunt?[mod.hunt]:[]);
  const cases = hunts.map(row).filter(entry=>entry!==null);

  const dates = [
    ...[...rows,...cases].flatMap((row) => ('doneAt' in row ? row.doneAt : (row.lastResult?.at ?? []))),
    ...Object.values(p.workspaces).map((workspace) => workspace.updatedAt),
  ];

  return {
    format: 'blockfall-progress',
    version: 1,
    exportedAt: now.toISOString(),
    app: appVersion(root),
    platform: process.platform,
    summary: {
      done: main.filter(isDone).length,
      total: main.length,
      bonus: { done: extra.filter(isDone).length, total: extra.length },
      stages,
      furthest: main.findLast(isDone)?.key ?? null,
      next: stages.find((stage) => stage.stage === active && !stage.bonus)?.next ??
        stages.find((stage) => stage.next && !stage.bonus)?.next ?? null,
      lastActive: dates.sort().at(-1) ?? null,
      solutionsRevealed: [...rows,...cases].filter((row) => 'solutionRevealed' in row && row.solutionRevealed).length,
      reviewCards: Object.keys(p.review.entries).length,
    },
    items: rows,
    bugHunts: {done:hunts.filter(isDone).length,total:hunts.length,items:cases},
  };
}
