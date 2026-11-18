import type { SaveVersion } from './draft';

export type Files = Record<string, string>;

export interface ItemSummary {
  kind: 'lesson' | 'drill' | 'forge' | 'bughunt';
  key: string;
  id: string;
  title: string;
  minutes?: number;
  done?: boolean;
  summary?: string;
  workspace?: string;
  step?: number;
  status?: 'new' | 'started' | 'passed';
  locked?: boolean;
}

export interface ModuleSummary {
  id: string;
  number: number;
  title: string;
  part: string;
  stage: number;
  summary: string;
  items: ItemSummary[];
}

export interface CurriculumData {
  modules: ModuleSummary[];
  lastVisited?: string;
  settings: { unlockAll: boolean };
  progressRecovery?: string | null;
}

export interface LessonData extends ItemSummary {
  body: string;
}

export interface TaskData extends ItemSummary {
  reviewCycle?: string;
  reviewOutcome?: 'right' | 'wrong';
  env: 'node' | 'dom';
  instructions: string;
  focus: string[];
  readonly: string[];
  preview: boolean;
  files: Files;
  hints: string[];
  hintCount: number;
  needs: { key: string; title: string }[];
  attempts: number;
  lastResult?: { passed: number; total: number; at: string };
  solutionAvailable: boolean;
  solutionRevealed: boolean;
}

export type ReviewCard =
  | { kind: 'quiz'; id: string; due: string; source: string; lesson: { key: string; title: string } }
  | { kind: 'drill'; id: string; due: string; key: string; title: string; summary: string };

export interface ReviewSession {
  cards: ReviewCard[];
  gapDays: number;
}

export interface LogLine {
  level: string;
  text: string;
  test?: string;
}
export interface TestResult {
  name: string;
  passed: boolean;
  ms: number;
  message?: string;
  stack?: string;
  hint?: string;
}
export interface CompileError {
  file: string;
  line: number;
  column: number;
  text: string;
  lineText?: string;
}
export interface RunOutput {
  mode: 'run' | 'test';
  ok: boolean;
  logs: LogLine[];
  results: TestResult[];
  compileErrors?: CompileError[];
  crashed?: { phase: string; message: string; stack?: string } | null;
  timedOut?: boolean;
  ms: number;
  firstPass?: boolean;
  reviewOutcome?: 'right' | 'wrong';
  attempts?: number;
  solutionAvailable?: boolean;
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `${res.status} ${res.statusText}`);
  return json as T;
}

export const itemUrl = (key: string, review: boolean | string = false) => `/api/${review ? 'review/items' : 'items'}/${key}`;

export const saveBody = (files: Files, version: SaveVersion | undefined, review: boolean | string = false) => ({ files, version, cycle: review });

export const api = {
  curriculum: () => call<CurriculumData>('GET', '/api/curriculum'),
  item: <T>(key: string, review: boolean | string = false) => call<T>('GET', itemUrl(key, review)),
  completeLesson: (key: string) => call('POST', `${itemUrl(key)}/complete`),
  save: (key: string, files: Files, version?: SaveVersion, review: boolean | string = false) => call('POST', `${itemUrl(key, review)}/save`, saveBody(files, version, review)),
  run: (key: string, files: Files, review: boolean | string = false) => call<RunOutput>('POST', `${itemUrl(key, review)}/run`, { files, persist: false, cycle: review }),
  submit: (key: string, files: Files, review: boolean | string = false) => call<RunOutput>('POST', `${itemUrl(key, review)}/submit`, { files, persist: false, cycle: review }),
  hint: (key: string, review: boolean | string = false) => call<{ hints: string[] }>('POST', `${itemUrl(key, review)}/hint`, { cycle: review }),
  solution: (key: string, review: boolean | string = false) => call<{ files: Files }>('POST', `${itemUrl(key, review)}/solution`, { cycle: review }),
  reset: (key: string, path: string, review: boolean | string = false) =>
    call<{ path: string; content: string }>('POST', `${itemUrl(key, review)}/reset`, {
      path, persist: false, cycle: review,
    }),
  preview: (key: string, files: Files, review: boolean | string = false) =>
    call<{ ok: boolean; url: string; compileErrors?: CompileError[] }>('POST', `${itemUrl(key, review)}/preview`, {
      files, persist: false, cycle: review,
    }),
  settings: (s: Partial<CurriculumData['settings']>) => call('PUT', '/api/settings', s),
  review: () => call<ReviewSession>('GET', '/api/review'),
  answerReview: (id: string, outcome: 'right' | 'wrong' | 'skip') => call('POST', '/api/review', { id, outcome }),
  restReview: () => call('POST', '/api/review/rest'),
  update: () =>
    call<{ current: string | null; latest: string | null; command: string | null }>('GET', '/api/update'),
};
