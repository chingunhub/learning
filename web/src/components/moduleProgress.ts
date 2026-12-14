import { stages } from '../../../shared/stages';
import type { ItemSummary, ModuleSummary } from '../api';

const NAMES: Record<ItemSummary['kind'], [string, string]> = {
  lesson: ['lesson', 'lessons'],
  drill: ['drill', 'drills'],
  bughunt: ['bug hunt', 'bug hunts'],
  forge: ['drill', 'drills'],
};

export function isDone(item: ItemSummary) {
  return item.kind === 'lesson' ? !!item.done : item.status === 'passed';
}

/** Resume at the next available item, or return to the playable capstone on completion. */
export function stageProgress(modules: ModuleSummary[]) {
  return stages.map((stage) => {
    const items = modules.filter((m) => m.stage === stage.number).flatMap((m) => m.items);
    const left = items.filter((item) => !isDone(item));
    const open = left.find((item) => !item.locked) ?? left[0] ?? items.at(-1);
    return { stage, done: items.length - left.length, total: items.length, open };
  });
}

/** The library and its mentor should always offer the same next activity. */
export function librarySelection(
  modules: ModuleSummary[],
  last: { mod: ModuleSummary; item: ItemSummary } | null,
  selected?: number,
) {
  const courses = stageProgress(modules).filter((course) => !!course.total);
  const course = courses.find((c) => c.stage.number === (selected ?? last?.mod.stage)) ?? courses[0];
  if (!course?.open) return null;
  const { stage, done, total, open } = course;
  const resume =
    last &&
    last.item.kind !== 'bughunt' &&
    last.mod.stage === stage.number &&
    !isDone(last.item) &&
    !last.item.locked
      ? last.item
      : null;
  const target = resume ?? open;
  const action = done === total ? 'Open final drill' : done || resume ? 'Continue' : 'Start course';
  const extra = last && last.item.key !== target.key && !last.item.locked ? last.item : undefined;
  return { courses, course, action, target, extra };
}

/** "1 forge step and 2 drills", in the order a module usually runs them. */
export function describeItems(items: ItemSummary[]) {
  const parts = (Object.keys(NAMES) as ItemSummary['kind'][]).flatMap((kind) => {
    const count = items.filter((item) => item.kind === kind).length;
    return count ? [count + ' ' + NAMES[kind][count === 1 ? 0 : 1]] : [];
  });
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : (parts[0] ?? '');
}

/** What this item leaves in its module, so the end of a module is never a surprise. */
export function afterThis(modules: ModuleSummary[], mod: ModuleSummary, key: string) {
  if (mod.hunt?.key === key)
    return 'Optional bug hunt in a separate copy. Your project stays as you left it.';
  const left = mod.items.filter((item) => item.key !== key && !isDone(item));
  if (left.length) return 'Then ' + describeItems(left) + ' left in chapter ' + mod.number + '.';
  const course = modules.filter((m) => m.stage === mod.stage);
  const next = course[course.findIndex((m) => m.id === mod.id) + 1];
  return next
    ? 'Last one in this chapter. Up next is chapter ' + next.number + ', ' + next.title + '.'
    : 'Last one in the course.';
}
