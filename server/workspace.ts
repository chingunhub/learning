import { isTaskLocal, taskSolution, taskStart, type Curriculum, type TaskItem } from './content.js';
import type { ItemProgress, Progress } from './progress.js';
import type { Files } from './runner.js';

export function taskLocked(cur: Curriculum, progress: Progress, task: TaskItem) {
  if (progress.settings.unlockAll || progress.items[task.key]?.status === 'passed') return false;
  if (task.unlockAfter) return progress.items[task.unlockAfter]?.status !== 'passed';
  const steps = cur.workspaces.get(task.base ?? task.workspace ?? '');
  const prior = task.base ? steps?.at(-1) : steps?.[(task.step ?? 0) - 1];
  return !!prior && progress.items[prior.key]?.status !== 'passed';
}

/** The workspace points to a stable item key, even if a new lesson is inserted earlier. */
function latestStep(cur: Curriculum, progress: Progress, name: string) {
  const steps = cur.workspaces.get(name)!;
  const workspace = progress.workspaces[name];
  if (!workspace) return -1;
  const known = steps.findIndex((step) => step.key === workspace.latest);
  if (known !== -1) return known;
  // Older saves have a shared project and per-item results, but no checkpoint history.
  return steps.findLastIndex((step) => {
    const item = progress.items[step.key];
    return (
      item?.status === 'passed' ||
      item?.files !== undefined ||
      Object.keys(step.starter).some(
        (path) => !step.readonly.includes(path) && Object.hasOwn(workspace.files, path),
      )
    );
  });
}

export function checkpointInfo(cur: Curriculum, p: Progress, task: TaskItem) {
  if (!task.workspace) return undefined;
  const latest = latestStep(cur, p, task.workspace);
  if (task.step! >= latest) return undefined;
  return {
    latest: cur.workspaces.get(task.workspace)![latest].key,
    reconstructed: !p.items[task.key]?.checkpoint,
  };
}

export function forgeFiles(cur: Curriculum, p: Progress, task: TaskItem, readonly: Set<string>): Files {
  const name = task.workspace!;
  const latest = latestStep(cur, p, name);
  const item = p.items[task.key];
  const workspace = p.workspaces[name];
  const steps = cur.workspaces.get(name)!;
  const historical = task.step! < latest;
  const reconstruct = historical && !item?.checkpoint;
  const files = reconstruct && item?.status === 'passed' ? taskSolution(cur, task) : taskStart(cur, task);
  let source = historical && item?.checkpoint ? item.checkpoint : (workspace?.files ?? {});
  const laterPaths = new Set<string>();
  // A jump can cross several revisions of the same file. Starting a new
  // drill with an unfinished gravity file, for example, would remove hold
  // and rotation from a later game. Carry only the nearest passing work that
  // no skipped drill changed. Never read a future answer into an empty gap.
  const fillingGap = reconstruct && workspace?.latest && item?.status !== 'passed' && !item?.files;
  if (task.step! > latest || fillingGap) {
    source = {};
    for (let i = task.step! - 1; i >= 0; i--) {
      const prior = steps[i];
      const state = p.items[prior.key];
      const saved = i === latest ? workspace?.files : state?.checkpoint;
      if (state?.status === 'passed' && saved) {
        source = saved;
        break;
      }
      for (const file of [...Object.keys(prior.starter), ...Object.keys(prior.solution)])
        laterPaths.add(file);
    }
  } else if (reconstruct) {
    // Older saves have no checkpoint records. Preserve any learner files
    // the following drills did not replace, including the authored room.
    // Skipping forward supplies reference code for prerequisites in the later project.
    // It is not a saved attempt at this exercise. Reopen a never-edited step at its starter.
    if (item?.status !== 'passed' && !item?.files) {
      for (const [path, reference] of Object.entries(task.solution)) {
        if (source[path] === reference) laterPaths.add(path);
      }
    }
    for (const step of cur.workspaces.get(name)!.slice(task.step! + 1, latest + 1)) {
      for (const path of [...Object.keys(step.starter), ...Object.keys(step.solution)]) laterPaths.add(path);
    }
  }
  for (const [path, content] of Object.entries(source)) {
    if (!readonly.has(path) && !isTaskLocal(path) && !laterPaths.has(path)) files[path] = content;
  }
  for (const [path, content] of Object.entries(item?.files ?? {})) {
    if (isTaskLocal(path) && !readonly.has(path)) files[path] = content;
  }
  return files;
}

function editableSources(files: Files, readonly: Set<string>) {
  return Object.fromEntries(
    Object.entries(files).filter(([path]) => !readonly.has(path) && !isTaskLocal(path)),
  );
}

export function saveForgeFiles(
  cur: Curriculum,
  p: Progress,
  task: TaskItem,
  item: ItemProgress,
  current: Files,
  incoming: Files,
  readonly: Set<string>,
) {
  const name = task.workspace!;
  const latest = latestStep(cur, p, name);
  const sources = editableSources(current, readonly);
  const local = { ...item.files };
  for (const [path, content] of Object.entries(incoming)) {
    if (!Object.hasOwn(current, path) || readonly.has(path) || typeof content !== 'string') continue;
    if (isTaskLocal(path)) local[path] = content;
    else sources[path] = content;
  }
  const workspace = (p.workspaces[name] ??= { files: {}, updatedAt: '' });
  if (task.step! < latest) {
    item.checkpoint = sources;
  } else {
    if (latest >= 0 && task.step! > latest) {
      const previous = cur.workspaces.get(name)![latest];
      const previousItem = p.items[previous.key];
      if (previousItem)
        previousItem.checkpoint = editableSources(forgeFiles(cur, p, previous, readonly), readonly);
    }
    workspace.files = sources;
    workspace.latest = task.key;
  }
  item.files = local;
  workspace.updatedAt = new Date().toISOString();
}
