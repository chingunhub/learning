import type { TestResult } from '../shared/checks.js';
export type { TestResult } from '../shared/checks.js';
import { fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { ROOT } from './paths.js';

export type Files = Record<string, string>;

export interface LogLine {
  level: 'log' | 'info' | 'warn' | 'error' | 'debug';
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
}

export interface RunRequest {
  mode: 'run' | 'test';
  files: Files;
  tests?: Files;
  env: 'node' | 'dom';
  entry?: string;
  timeoutMs?: number;
}

const RUNS = join(ROOT, '.runs');
const HARNESS = join(ROOT, 'sandbox', 'harness.mjs');
const KIT_URL = pathToFileURL(join(ROOT, 'sandbox', 'kit.mjs')).href;

export function safePath(p: string): string {
  const n = normalize(p).replace(/\\/g, '/');
  if (n.startsWith('..') || n.startsWith('/') || /^[a-zA-Z]:/.test(n)) throw new Error(`Bad path: ${p}`);
  return n;
}

export async function writeTree(dir: string, files: Files) {
  for (const [p, content] of Object.entries(files)) {
    const full = join(dir, safePath(p));
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, content, 'utf8');
  }
}

const kitPlugin: esbuild.Plugin = {
  name: 'blockfall-kit',
  setup(build) {
    build.onResolve({ filter: /^@blockfall\/kit$/ }, () => ({ path: KIT_URL, external: true }));
  },
};

function toCompileErrors(err: unknown): CompileError[] | null {
  const e = err as { errors?: esbuild.Message[] };
  if (!e?.errors?.length) return null;
  return e.errors.map((m) => ({
    file: (m.location?.file ?? '').replace(/\\/g, '/'),
    line: m.location?.line ?? 0,
    column: m.location?.column ?? 0,
    text: m.text,
    lineText: m.location?.lineText,
  }));
}

export async function bundleNode(runDir: string, entry: string, outName: string) {
  const outfile = join(runDir, '__out', outName + '.mjs');
  await esbuild.build({
    absWorkingDir: runDir,
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    packages: 'external',
    jsx: 'automatic',
    sourcemap: 'inline',
    outfile,
    logLevel: 'silent',
    plugins: [kitPlugin],
  });
  return outfile;
}

let activeJobs = 0;
export const grading = () => activeJobs > 0;
export async function runJob(req: RunRequest): Promise<RunOutput> {
  activeJobs++;
  try {
    return await executeJob(req);
  } finally {
    activeJobs--;
  }
}

async function executeJob(req: RunRequest): Promise<RunOutput> {
  const started = Date.now();
  const id = Date.now().toString(36) + randomBytes(3).toString('hex');
  const runDir = join(RUNS, id);
  const base: RunOutput = { mode: req.mode, ok: false, logs: [], results: [], ms: 0 };
  await mkdir(runDir, { recursive: true });

  try {
    await writeTree(runDir, req.files);
    let entry: string;
    if (req.mode === 'test') {
      const testFiles = Object.fromEntries(
        Object.entries(req.tests ?? {}).map(([p, c]) => [`__tests__/${p}`, c]),
      );
      await writeTree(runDir, testFiles);
      entry = Object.keys(testFiles).find((p) => /task\.test\.tsx?$/.test(p)) ?? '';
      if (!entry) throw new Error('Task has no tests/task.test.ts');
    } else {
      entry = req.entry ?? 'playground.ts';
      if (!(entry in req.files)) {
        return { ...base, ms: Date.now() - started, crashed: { phase: 'load', message: `No ${entry} to run.` } };
      }
    }

    let bundle: string;
    try {
      bundle = await bundleNode(runDir, entry, 'entry');
    } catch (err) {
      const compileErrors = toCompileErrors(err);
      if (compileErrors) {
        // Errors inside hidden tests usually mean a missing export in learner code.
        for (const ce of compileErrors) {
          if (ce.file.startsWith('__tests__/')) {
            ce.file = '(hidden tests)';
            ce.lineText = undefined;
          }
        }
        return { ...base, compileErrors, ms: Date.now() - started };
      }
      throw err;
    }

    const job = {
      mode: req.mode,
      bundle,
      runDir,
      env: req.env,
    };
    const jobPath = join(runDir, 'job.json');
    await writeFile(jobPath, JSON.stringify(job));

    const out = await new Promise<RunOutput>((resolve) => {
      const child = fork(HARNESS, [jobPath], {
        cwd: runDir,
        windowsHide: true,
        execArgv: ['--enable-source-maps', '--max-old-space-size=512', '--no-warnings'],
        stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
        // A learner's JS should not inherit the parent's provider keys or app configuration.
        env: {
          ...Object.fromEntries(Object.entries(process.env).filter(([name]) =>
            /^(path|pathext|systemroot|windir|temp|tmp|tmpdir|lang|lc_all|tz)$/i.test(name))),
          NODE_ENV:'test', FORCE_COLOR:'0',
        },
      });
      const extra: LogLine[] = [];
      child.stdout?.on('data', (d) => extra.push({ level: 'log', text: String(d).trimEnd() }));
      child.stderr?.on('data', (d) => extra.push({ level: 'error', text: String(d).trimEnd() }));
      let settled = false;
      let reported: Omit<RunOutput, 'ok' | 'ms'> | undefined;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        child.kill('SIGKILL');
        resolve({
          ...base,
          logs: extra,
          timedOut: true,
          crashed: {
            phase: 'timeout',
            message: `Stopped after ${(req.timeoutMs ?? 30000) / 1000}s. An infinite loop, or a promise that never resolves?`,
          },
          ms: Date.now() - started,
        });
      }, req.timeoutMs ?? 30000);

      child.on('message', (msg: { type: string; out: Omit<RunOutput, 'ok' | 'ms'> }) => {
        if (msg?.type === 'done' && !settled) reported = msg.out;
      });
      child.on('error', (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ ...base, logs: extra, crashed: { phase: 'platform', message: error.message }, ms: Date.now() - started });
      });
      // Windows keeps a child's working directory locked until the process closes.
      child.on('close', (code) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (reported) {
          const results = reported.results ?? [];
          resolve({
            ...base,
            ...reported,
            logs: [...(reported.logs ?? []), ...extra.filter((l) => l.text && !/ExperimentalWarning/.test(l.text))],
            ok: !reported.crashed && (req.mode === 'run' || (results.length > 0 && results.every((r) => r.passed))),
            ms: Date.now() - started,
          });
          return;
        }
        resolve({
          ...base,
          logs: extra,
          crashed: { phase: 'exit', message: `The sandbox process exited unexpectedly (code ${code}).` },
          ms: Date.now() - started,
        });
      });
    });
    return out;
  } catch (err) {
    return {
      ...base,
      crashed: { phase: 'platform', message: (err as Error).message },
      ms: Date.now() - started,
    };
  } finally {
    if (!process.env.BLOCKFALL_KEEP_RUNS) {
      await rm(runDir, { recursive: true, force: true, maxRetries: 4, retryDelay: 50 }).catch((error) =>
        console.warn('[blockfall] Could not remove completed run:', runDir, error.message),
      );
    }
  }
}

/** Remove leftover run folders from crashed runs. */
export async function cleanupRuns() {
  // A second local server or the verifier can be writing a run in the same checkout.
  const staleBefore = Date.now() - 24 * 60 * 60 * 1000;
  const entries = await readdir(RUNS, { withFileTypes: true }).catch(() => []);
  await Promise.all(entries.filter((entry) => entry.isDirectory()).map(async (entry) => {
    const dir = join(RUNS, entry.name);
    const info = await stat(dir).catch(() => null);
    if (info && info.mtimeMs < staleBefore) await rm(dir, { recursive: true, force: true }).catch(() => {});
  }));
}
