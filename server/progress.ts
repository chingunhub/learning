import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { createProgressStore } from './progress-store.js';
import { DATA_DIR } from './paths.js';
import type { Files } from './runner.js';

export interface ItemProgress {
  status: 'started' | 'passed';
  attempts: number;
  hintsShown: number;
  /** Zero-based positions in the order opened. Omitted by earlier versions. */
  hintOrder?: number[];
  solutionRevealed: boolean;
  passedAt?: string;
  lastResult?: { passed: number; total: number; at: string };
  /** Drills: all editable files. Forge steps: only task-local files (playground). */
  files?: Files;
  /** Editable source at this forge step once the project has moved on. */
  checkpoint?: Files;
}

export interface ReviewEntry {
  /** Reviews answered right so far. */
  stage: number;
  due: string;
  at: string;
}

export interface ReviewAttempt extends ItemProgress {
  coached?: boolean;
  cycle: string;
  files: Files;
  reviewOutcome?: 'right' | 'wrong';
}

export interface Progress {
  version: 1;
  items: Record<string, ItemProgress>;
  lessons: Record<string, { doneAt: string }>;
  workspaces: Record<string, { files: Files; updatedAt: string; latest?: string }>;
  settings: {
    unlockAll: boolean;
    /** The mentor provider and model last used. Never the key. */
    mentor?: { provider: string; model?: string };
  };
  /** Spaced review, kept apart from pass or fail. */
  review: {
    entries: Record<string, ReviewEntry>;
    restedOn?: string;
    attempts?: Record<string, ReviewAttempt>;
  };
  lastVisited?: string;
}

// One learner can keep several complete playthroughs. Each HTTP request,
// including its asynchronous grading work, stays bound to its own directory.
export interface LearningRun {
  id: string;
  name: string;
  started: string | null;
}
const primary: LearningRun = { id: 'main', name: 'Original run', started: null };
const runsDir = join(DATA_DIR, 'runs');
const contexts = new AsyncLocalStorage<LearningRun>();
const stores = new Map<string, ReturnType<typeof createProgressStore>>();
const isId = (id: string) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
export const activeRun = () => contexts.getStore() ?? primary;
export const runDirectory = () => (activeRun().id === 'main' ? DATA_DIR : join(runsDir, activeRun().id));
export function findRun(id: string): LearningRun | undefined {
  if (id === 'main') return primary;
  if (!isId(id)) return;
  try {
    const meta = JSON.parse(readFileSync(join(runsDir, id, 'run.json'), 'utf8'));
    if (meta.id === id && typeof meta.name === 'string' && typeof meta.started === 'string')
      return { id, name: meta.name, started: meta.started };
  } catch {
    /* Incomplete directory or unknown id. Never redirect a save to the default. */
  }
}
export function allRuns() {
  const others = (existsSync(runsDir) ? readdirSync(runsDir) : [])
    .filter(isId)
    .map(findRun)
    .filter((run): run is LearningRun => !!run);
  return [primary, ...others.sort((a, b) => b.started!.localeCompare(a.started!))];
}
export function withRun<T>(run: LearningRun, fn: () => T) {
  return contexts.run(run, fn);
}
function currentStore() {
  const id = activeRun().id;
  if (!stores.has(id)) stores.set(id, createProgressStore(runDirectory()));
  return stores.get(id)!;
}
export function startRun(name: string): LearningRun {
  const run = { id: randomUUID(), name: name.trim().slice(0, 42), started: new Date().toISOString() };
  if (!run.name) throw new Error('Give your run a name.');
  const mentor = getProgress().settings.mentor;
  return withRun(run, () => {
    const dir = runDirectory();
    mkdirSync(dir, { recursive: true });
    const store = currentStore();
    if (mentor) store.get().settings.mentor = { ...mentor };
    store.get();
    store.flush();
    writeFileSync(join(dir, 'run.json'), JSON.stringify(run), { flag: 'wx' });
    return run;
  });
}
export const getProgress = () => currentStore().get();
export const saveProgress = () => currentStore().save();
export const flush = () => currentStore().flush();
export const flushAll = () => {
  for (const store of stores.values()) store.flush();
};
export const progressRecovery = () => currentStore().recovery;

export function itemProgress(key: string): ItemProgress {
  const p = getProgress();
  return (p.items[key] ??= { status: 'started', attempts: 0, hintsShown: 0, solutionRevealed: false });
}

export function peekItem(key: string): ItemProgress | undefined {
  return getProgress().items[key];
}

/**
 * The one rule for the reference answer: open once the step has passed or after 3 submitted
 * attempts. The Solution button and the mentor's read_reference tool both go through it.
 */
export function solutionAvailable(ip: ItemProgress | undefined): boolean {
  return ip?.status === 'passed' || (ip?.attempts ?? 0) >= 3;
}
