import type { CodeVersion } from '../../shared/versions';
import type { CourseMatches } from '../../shared/search';
import type { TestResult } from '../../shared/checks';
export type { TestResult } from '../../shared/checks';
import type { Playable } from '../../shared/builds';
import type { TraceBuild } from '../../shared/trace';
import { deskId, runUrl } from './learningRun';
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
  unlockAfter?: string;
}

export interface ModuleSummary {
  id: string;
  number: number;
  title: string;
  part: string;
  stage: number;
  summary: string;
  items: ItemSummary[];
  hunt?: ItemSummary;
}

export interface LearningRun {
  id: string;
  name: string;
  started: string | null;
}

export interface CurriculumData {
  learningRun?: LearningRun;
  modules: ModuleSummary[];
  lastVisited?: string;
  settings: { unlockAll: boolean };
  progressRecovery?: string | null;
}

export interface LessonData extends ItemSummary {
  body: string;
}

export interface TaskData extends ItemSummary {
  parts?: import('../../shared/drill-part').DrillPart[];
  example?: string;
  checkpoint?: { latest: string; reconstructed: boolean };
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
  hintTitles?: string[];
  hintOrder?: number[];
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
  versionWarning?: string;
  attempts?: number;
  solutionAvailable?: boolean;
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(runUrl(url), {
    method,
    headers: body ? { 'content-type': 'application/json', 'x-blockfall-desk': deskId } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `${res.status} ${res.statusText}`);
  return json as T;
}

export const itemUrl = (key: string, review: boolean | string = false) =>
  `/api/${review ? 'review/items' : 'items'}/${key}`;

export const saveBody = (
  files: Files,
  version: SaveVersion | undefined,
  review: boolean | string = false,
) => ({ files, version, cycle: review });

export const api = {
  find: (text: string, stage?: number, more = false) =>
    call<CourseMatches>('POST', '/api/find', { text, stage, more }),
  previewLine: (url: string, line: number, column: number) => {
    const target = new URL(url, location.href);
    target.searchParams.set('line', String(line));
    target.searchParams.set('column', String(column));
    return call<{ file: string; line: number } | null>('GET', target.pathname + 'location' + target.search);
  },
  reference: (key: string) => call<LessonData>('GET', itemUrl(key) + '?reference=1'),
  build: (key: string, use: string[]) => call<Playable>('POST', '/api/builds/' + key, { use }),
  demo: (key: string) => call<{ url: string }>('POST', '/api/demos/' + key),
  trace: (example: string, files?: Files, focus?: string[]) =>
    call<TraceBuild>('POST', '/api/trace', { example, files, focus }),
  learningRuns: () => call<LearningRun[]>('GET', '/api/learning-runs'),
  newRun: (name: string) => call<LearningRun>('POST', '/api/learning-runs', { name }),
  curriculum: () => call<CurriculumData>('GET', '/api/curriculum'),
  item: <T>(key: string, review: boolean | string = false) => call<T>('GET', itemUrl(key, review)),
  completeLesson: (key: string) => call('POST', `${itemUrl(key)}/complete`),
  save: (key: string, files: Files, version?: SaveVersion, review: boolean | string = false) =>
    call('POST', `${itemUrl(key, review)}/save`, saveBody(files, version, review)),
  versions: (key: string) => call<CodeVersion[]>('GET', itemUrl(key) + '/versions'),
  keep: (key: string, files: Files, kind: 'backup' | 'named', name?: string) =>
    call<CodeVersion[]>('POST', itemUrl(key) + '/versions', { files, kind, name }),
  forget: (key: string, id: string) => call<CodeVersion[]>('DELETE', itemUrl(key) + '/versions', { id }),
  run: (key: string, files: Files, review: boolean | string = false) =>
    call<RunOutput>('POST', `${itemUrl(key, review)}/run`, { files, persist: false, cycle: review }),
  submit: (key: string, files: Files, review: boolean | string = false) =>
    call<RunOutput>('POST', `${itemUrl(key, review)}/submit`, { files, persist: false, cycle: review }),
  hint: (key: string, review: boolean | string = false, index?: number) =>
    call<{ hints: string[]; hintOrder: number[] }>('POST', `${itemUrl(key, review)}/hint`, {
      cycle: review,
      index,
    }),
  solution: (key: string, review: boolean | string = false) =>
    call<{ files: Files }>('POST', `${itemUrl(key, review)}/solution`, { cycle: review }),
  reset: (key: string, path: string, review: boolean | string = false) =>
    call<{ path: string; content: string }>('POST', `${itemUrl(key, review)}/reset`, {
      path,
      persist: false,
      cycle: review,
    }),
  preview: (key: string, files: Files, review: boolean | string = false) =>
    call<{ ok: boolean; url: string; compileErrors?: CompileError[] }>(
      'POST',
      `${itemUrl(key, review)}/preview`,
      {
        files,
        persist: false,
        cycle: review,
      },
    ),
  settings: (s: Partial<CurriculumData['settings']>) => call('PUT', '/api/settings', s),
  review: () => call<ReviewSession>('GET', '/api/review'),
  answerReview: (id: string, outcome: 'right' | 'wrong' | 'skip') =>
    call('POST', '/api/review', { id, outcome }),
  restReview: () => call('POST', '/api/review/rest'),
  update: () =>
    call<{ current: string | null; latest: string | null; command: string | null }>('GET', '/api/update'),
};
