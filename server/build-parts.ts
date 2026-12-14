import { stages } from '../shared/stages.js';
import type { ProjectPart } from '../shared/builds.js';
import type { Curriculum, TaskItem } from './content.js';
import type { Progress } from './progress.js';
import type { Files } from './runner.js';
import { forgeFiles } from './workspace.js';

/**
 * A performance can borrow code from finished projects in this learning run.
 * Never change the drill workspace, its grading inputs or the mounted defaults.
 * Only paths the curriculum already mounted are eligible for replacement.
 */
export function assemble(cur: Curriculum, progress: Progress, task: TaskItem, current: Files, use: string[]) {
  const first = cur.workspaces.get(task.workspace ?? '')?.[0];
  const libraries = first?.libraries ?? {};
  const files = { ...current };
  const parts: ProjectPart[] = [];
  if (use.some((key) => !Object.hasOwn(libraries, key))) throw new Error('Unknown course library.');
  for (const [folder, workspace] of Object.entries(libraries)) {
    const steps = cur.workspaces.get(workspace)!;
    const last = steps.at(-1)!;
    const stage = cur.modules.find((m) => m.id === last.moduleId)?.stage;
    const name = stages.find((s) => s.number === stage)?.name ?? workspace;
    const passed = steps.filter((s) => progress.items[s.key]?.status === 'passed').length;
    const personal = use.includes(folder);
    if (personal) {
      if (passed !== steps.length)
        throw new Error('Finish all the drills in ' + name + ' before using its code.');
      const readonly = new Set(steps.flatMap((step) => step.readonly));
      const saved = forgeFiles(cur, progress, last, readonly);
      for (const key of Object.keys(files)) {
        if (!key.startsWith(folder + '/')) continue;
        const path = 'src' + key.slice(folder.length);
        if (Object.hasOwn(saved, path)) files[key] = saved[path];
      }
    }
    parts.push({ course: stage ?? 0, folder, name, personal, passed, total: steps.length, imported: [] });
  }
  const inputs = new Set<string>();
  // Some early checkpoints mount libraries that only later drills use.
  // Don't offer an option that would have no effect in the current game.
  function report(): ProjectPart[] {
    return parts
      .map((part) => ({
        ...part,
        imported: [...inputs]
          .filter((file) => file.startsWith(part.folder + '/') && Object.hasOwn(files, file))
          .sort(),
      }))
      .filter((part) => part.personal || part.imported.length > 0);
  }
  return { files, inputs, report };
}
export type Assembly = ReturnType<typeof assemble>;

export function describeBuild(parts: ProjectPart[]) {
  if (!parts.length) return [];
  return [
    '## Earlier projects in this build',
    '',
    'Each folder below contains a snapshot. Edits to the original courses will not change this copy.',
    'The file list includes imports in the browser, planner and server for this drill.',
    '',
    ...parts.flatMap((part) => [
      '### ' + part.name + ' · ' + (part.personal ? 'My saved project' : 'Supplied version'),
      '',
      ...part.imported.map((path) => '- `' + path + '`'),
      '',
    ]),
  ];
}
