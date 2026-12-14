import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import matter from 'gray-matter';
import { CONTENT_DIR } from './paths.js';
import type { Files } from './runner.js';

export type TaskKind = 'drill' | 'forge' | 'bughunt';

export interface LessonItem {
  kind: 'lesson';
  key: string;
  id: string;
  moduleId: string;
  title: string;
  minutes: number;
  body: string;
}

export interface TaskItem {
  /** Set only on a mentor subject for a separate review copy. */
  reviewOf?: string;
  kind: TaskKind;
  key: string;
  id: string;
  moduleId: string;
  title: string;
  summary: string;
  env: 'node' | 'dom';
  focus: string[];
  readonly: string[];
  /** Entry file (in the task's files) for a browser preview, if any. */
  preview?: string;
  /** Capstone workspace this task writes into. */
  workspace?: string;
  /** Supplied source trees on the first drill. Keys are destination folders. */
  libraries?: Record<string, string>;
  /** Order of this step inside its workspace (0-based). */
  step?: number;
  /** A finished workspace this task runs on. It adds no step and saves nothing back into it. */
  base?: string;
  /** Optional debugging case, built from a specific scene without touching its workspace. */
  scene?: string;
  unlockAfter?: string;
  /** Lessons to go back to when stuck, as item keys. */
  needs: string[];
  instructions: string;
  parts?: import('../shared/drill-part.js').DrillPart[];
  hints: string[];
  hintTitles?: string[];
  starter: Files;
  solution: Files;
  tests: Files;
  /** Public, editable example used in Trace, separate from hidden checks. */
  example?: string;
}

export type Item = LessonItem | TaskItem;

export interface ModuleInfo {
  id: string;
  number: number;
  title: string;
  part: string;
  stage: number;
  summary: string;
  items: Item[];
  hunt?: TaskItem;
}

export interface Curriculum {
  modules: ModuleInfo[];
  byKey: Map<string, Item>;
  /** Forge steps in course order, per workspace. */
  workspaces: Map<string, TaskItem[]>;
}

function readTree(dir: string): Files {
  const out: Files = {};
  if (!existsSync(dir)) return out;
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) walk(full);
      else out[relative(dir, full).replace(/\\/g, '/')] = readFileSync(full, 'utf8');
    }
  };
  walk(dir);
  return out;
}

/** Split "## Hints" (with "### ..." sub-sections) out of the task body. */
function splitHints(body: string): { instructions: string; hints: string[]; hintTitles?: string[] } {
  const idx = body.search(/^## Hints\s*$/m);
  if (idx === -1) return { instructions: body.trim(), hints: [] };
  const instructions = body.slice(0, idx).trim();
  const text = body.slice(idx).replace(/^## Hints\s*$/m, '');
  const titles = Array.from(text.matchAll(/^### (.*)$/gm), (m) => m[1].replace(/\x60/g, '').trim());
  const hints = text
    .split(/^### .*$/m)
    .map((h) => h.trim())
    .filter(Boolean);
  const named =
    titles.length === hints.length && titles.length > 0 && titles.every((t) => t && !/^\d+$/.test(t));
  return { instructions, hints, hintTitles: named ? titles : undefined };
}

export function loadCurriculum(): Curriculum {
  const modules: ModuleInfo[] = [];
  const byKey = new Map<string, Item>();
  const workspaces = new Map<string, TaskItem[]>();
  const libraries: { first: TaskItem; name: string; workspace: string }[] = [];

  const dirs = readdirSync(CONTENT_DIR)
    .filter((d) => /^m\d\d-/.test(d) && statSync(join(CONTENT_DIR, d)).isDirectory())
    .sort();

  // Chapter IDs are permanent URLs. Later additions can extend an earlier course.
  const manifests = dirs.map((dir) => {
    const mdir = join(CONTENT_DIR, dir);
    const meta = JSON.parse(readFileSync(join(mdir, 'module.json'), 'utf8')) as {
      title: string;
      part: string;
      stage: number;
      summary: string;
      items: string[];
      hunt?: string;
    };
    return { dir, mdir, meta };
  });
  manifests.sort((a, b) => a.meta.stage - b.meta.stage || a.dir.localeCompare(b.dir));
  for (const { dir, mdir, meta } of manifests) {
    const moduleId = dir.slice(0, 3);
    const mod: ModuleInfo = {
      id: moduleId,
      number: modules.filter((m) => m.stage === meta.stage).length + 1,
      title: meta.title,
      part: meta.part,
      stage: meta.stage,
      summary: meta.summary,
      items: [],
    };

    for (const itemId of meta.hunt ? [...meta.items, meta.hunt] : meta.items) {
      const key = `${moduleId}/${itemId}`;
      const lessonPath = join(mdir, itemId + '.md');
      const taskDir = join(mdir, itemId);
      let item: Item;
      if (existsSync(lessonPath)) {
        const { data, content } = matter(readFileSync(lessonPath, 'utf8'));
        item = {
          kind: 'lesson',
          key,
          id: itemId,
          moduleId,
          title: data.title ?? itemId,
          minutes: data.minutes ?? 10,
          body: content,
        };
      } else if (existsSync(join(taskDir, 'task.md'))) {
        const { data, content } = matter(readFileSync(join(taskDir, 'task.md'), 'utf8'));
        const { instructions, hints, hintTitles } = splitHints(content);
        item = {
          kind: data.kind ?? 'drill',
          key,
          id: itemId,
          moduleId,
          title: data.title ?? itemId,
          summary: data.summary ?? '',
          env: data.env ?? 'node',
          focus: data.focus ?? [],
          readonly: data.readonly ?? [],
          preview: data.preview,
          workspace: data.workspace,
          base: data.base,
          scene: data.scene,
          needs: data.needs ?? [],
          instructions,
          parts: data.parts,
          hints,
          hintTitles,
          starter: readTree(join(taskDir, 'starter')),
          solution: readTree(join(taskDir, 'solution')),
          tests: readTree(join(taskDir, 'tests')),
          example: existsSync(join(taskDir, 'example.js'))
            ? readFileSync(join(taskDir, 'example.js'), 'utf8')
            : undefined,
        };
        if (item.workspace) {
          const list = workspaces.get(item.workspace) ?? [];
          // Cross-course dependencies are explicit so a fresh learner can start any
          // course. The earlier project's editable files and progress stay separate.
          const mounts = { ...(data.engine ? { engine: data.engine } : {}), ...data.libraries };
          for (const [name, workspace] of Object.entries(mounts)) {
            if (!/^[a-z][a-z0-9-]*$/.test(name) || name === 'src')
              throw new Error(`[content] invalid library name ${name} in ${key}`);
            if (
              list.length ||
              typeof workspace !== 'string' ||
              !workspaces.has(workspace) ||
              workspace === item.workspace
            )
              throw new Error(`[content] ${key} needs an earlier library at the start of its workspace`);
            libraries.push({ first: item, name, workspace });
          }
          item.step = list.length;
          list.push(item);
          workspaces.set(item.workspace, list);
        }
      } else {
        throw new Error(`[content] missing item ${key}`);
      }
      if (itemId === meta.hunt) {
        if (item.kind !== 'bughunt' || item.workspace || item.base || !item.scene)
          throw new Error('[content] Invalid optional case ' + key);
        mod.hunt = item;
      } else mod.items.push(item);
      if (byKey.has(key)) throw new Error(`[content] duplicate item ${key}`);
      byKey.set(key, item);
    }
    modules.push(mod);
  }
  const curriculum = { modules, byKey, workspaces };
  // Wait for all manifests before taking the finished engine's reference state.
  // Only sources are mounted. Later drills inherit them through normal forge composition.
  for (const { first, name, workspace } of libraries) {
    (first.libraries ??= {})[name] = workspace;
    const files = cumulative(curriculum, workspace, workspaces.get(workspace)!.length);
    for (const [path, code] of Object.entries(files)) {
      if (!path.startsWith('src/')) continue;
      const mounted = name + '/' + path.slice(4);
      if (mounted in first.starter)
        throw new Error(`[content] duplicate library file ${mounted} in ${first.key}`);
      first.starter[mounted] = code;
      first.readonly.push(mounted);
    }
  }
  // A report starts with a specific chapter build. Freeze the rest of that
  // build, give the student only the broken file(s), and keep the original
  // checks alongside the report's reproduction. No dependency on user files.
  for (const mod of modules) {
    const hunt = mod.hunt;
    if (!hunt) continue;
    const source = mod.items.find((item) => item.key === hunt.scene);
    const last = mod.items.at(-1);
    if (!source || source.kind === 'lesson' || !source.workspace || !last || last.kind === 'lesson')
      throw new Error('[content] Invalid source or unlock step for ' + hunt.key);
    hunt.unlockAfter = last.key;
    const clean = taskSolution(curriculum, source);
    const editable = Object.keys(hunt.starter);
    if (
      !editable.length ||
      editable.some((file) => !(file in source.solution) || clean[file] === hunt.starter[file])
    )
      throw new Error('[content] A report needs an altered copy of an editable file in ' + hunt.key);
    hunt.focus = editable;
    hunt.readonly = Object.keys(clean).filter((file) => !editable.includes(file));
    hunt.solution = Object.fromEntries(editable.map((file) => [file, clean[file]]));
    hunt.starter = { ...clean, ...hunt.starter };
    hunt.preview = source.preview;
    hunt.env = source.env;
    hunt.needs = source.needs;
    hunt.tests = { ...source.tests, ...hunt.tests };
    if (hunt.tests['report.test.ts']) {
      hunt.tests['task.test.ts'] = "import './report.test';\n" + source.tests['task.test.ts'];
    }
    if (!hunt.example || !hunt.preview || !hunt.tests['task.test.ts'])
      throw new Error('[content] Missing reproduction for ' + hunt.key);
  }
  return curriculum;
}

const TASK_LOCAL = new Set(['playground.ts', 'playground.tsx']);
export const isTaskLocal = (p: string) => TASK_LOCAL.has(p);

/**
 * Reference state of a workspace *before* step `n`: every earlier step's starter (new files and
 * provided read-only helpers) overlaid with its solution. Task-local files are excluded.
 */
export function cumulative(cur: Curriculum, workspace: string, n: number): Files {
  const steps = cur.workspaces.get(workspace) ?? [];
  const files: Files = {};
  for (const s of steps.slice(0, n)) {
    for (const [p, c] of Object.entries({ ...s.starter, ...s.solution })) {
      if (!isTaskLocal(p)) files[p] = c;
    }
  }
  return files;
}

/** Files a forge step starts from if the learner had no saved work: reference(<n) + new starter files. */
export function stepBase(cur: Curriculum, task: TaskItem): Files {
  return { ...cumulative(cur, task.workspace!, task.step!), ...task.starter };
}

/** Reference solution state *after* a step. */
export function stepSolution(cur: Curriculum, task: TaskItem): Files {
  return { ...stepBase(cur, task), ...task.solution };
}

/** Files any task starts from with no saved work. */
export function taskStart(cur: Curriculum, task: TaskItem): Files {
  if (task.base) {
    const steps = cur.workspaces.get(task.base) ?? [];
    return { ...cumulative(cur, task.base, steps.length), ...task.starter };
  }
  return task.workspace ? stepBase(cur, task) : task.starter;
}

export function taskSolution(cur: Curriculum, task: TaskItem): Files {
  return { ...taskStart(cur, task), ...task.solution };
}
