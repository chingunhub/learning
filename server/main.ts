import express, { type Request, type Response, type NextFunction } from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  loadCurriculum,
  taskStart,
  isTaskLocal,
  type Curriculum,
  type TaskItem,
  type Item,
} from './content.js';
import { getProgress, itemProgress, peekItem, saveProgress, flush, solutionAvailable, progressRecovery } from './progress.js';
import { mountReviewWorkbench } from './review-workbench.js';
import { createSaveOrder } from './save-order.js';
import { exportProgress } from './progress-export.js';
import { applyReview, restReview, reviewSession, type ReviewOutcome } from './review.js';
import { runJob, cleanupRuns, type Files } from './runner.js';
import { buildBrowserBundle, getBundle, previewHtml } from './services.js';
import { PORT, ROOT } from './paths.js';
import { mountMentor } from './mentor/routes.js';
import { updateStatus } from './update.js';
import { emitActivity } from './mentor/activity.js';

const DEV = process.argv.includes('--dev');
let loaded: Curriculum = loadCurriculum();
/** In dev mode the course is read again on every request, so content edits show at once. */
function curriculum() {
  if (DEV) loaded = loadCurriculum();
  return loaded;
}

const app = express();
const orderedSave = createSaveOrder();
app.use(express.json({ limit: '5mb' }));

// ---------- helpers ----------

function getItem(req: Request): Item | undefined {
  return curriculum().byKey.get(`${req.params.mod}/${req.params.item}`);
}

function asTask(req: Request, res: Response): TaskItem | null {
  const item = getItem(req);
  if (!item || item.kind === 'lesson') {
    res.status(404).json({ error: 'No such task' });
    return null;
  }
  return item;
}

/**
 * Read-only paths for a forge step: every provided file declared by any step of its workspace.
 * Later steps count too, because a learner who comes back to an earlier step is shown the
 * read-only helpers their later code needs (see taskFiles).
 */
function readonlyPaths(task: TaskItem): string[] {
  const workspace = task.workspace ?? task.base;
  if (!workspace) return task.readonly;
  const steps = curriculum().workspaces.get(workspace) ?? [];
  return [...new Set([...steps.flatMap((s) => s.readonly), ...task.readonly])];
}

function isLocked(task: TaskItem): boolean {
  if (getProgress().settings.unlockAll) return false;
  if (task.base) return peekItem(curriculum().workspaces.get(task.base)!.at(-1)!.key)?.status !== 'passed';
  if (!task.workspace || task.step === 0) return false;
  const prev = curriculum().workspaces.get(task.workspace)![task.step! - 1];
  return peekItem(prev.key)?.status !== 'passed';
}

/** The learner's finished project with the task's own files laid over it. */
function baseFiles(task: TaskItem): Files {
  const files = taskStart(curriculum(), task);
  const ro = new Set(readonlyPaths(task));
  const ws = getProgress().workspaces[task.base!]?.files ?? {};
  for (const [path, content] of Object.entries(ws)) {
    if (path in files && !ro.has(path) && !(path in task.starter)) files[path] = content;
  }
  return files;
}

function taskFiles(task: TaskItem): Files {
  const saved = peekItem(task.key)?.files ?? {};
  if (task.base) return { ...baseFiles(task), ...saved };
  if (!task.workspace) {
    const files: Files = { ...task.starter };
    for (const p of Object.keys(files)) if (p in saved && !task.readonly.includes(p)) files[p] = saved[p];
    return files;
  }
  const ro = new Set(readonlyPaths(task));
  const files = taskStart(curriculum(), task);
  const ws = getProgress().workspaces[task.workspace]?.files ?? {};
  for (const [p, c] of Object.entries(ws)) if (!ro.has(p) && p in files) files[p] = c;
  // Files the learner created in earlier steps that are no longer in the base are kept too.
  const fromLater = Object.keys(ws).some((p) => !(p in files));
  for (const [p, c] of Object.entries(ws)) if (!(p in files)) files[p] = c;
  // A learner who comes back to an earlier step brings files from later steps with them. Those
  // files may import read-only helpers that the later steps supplied, so those come along too.
  if (fromLater) {
    const steps = curriculum().workspaces.get(task.workspace) ?? [];
    for (const later of steps.slice(task.step! + 1)) {
      for (const p of later.readonly) if (!(p in files) && p in later.starter) files[p] = later.starter[p];
    }
  }
  for (const [p, c] of Object.entries(saved)) if (isTaskLocal(p)) files[p] = c;
  return files;
}

function saveFiles(task: TaskItem, incoming: Files) {
  const current = taskFiles(task);
  const ro = new Set(readonlyPaths(task));
  const ip = itemProgress(task.key);
  if (task.base) {
    // Only what differs from the base, so this task never rewrites the learner's project.
    const base = baseFiles(task);
    const files: Files = {};
    for (const [path, content] of Object.entries(current)) {
      const next = typeof incoming[path] === 'string' ? incoming[path] : content;
      if (!ro.has(path) && next !== base[path]) files[path] = next;
    }
    ip.files = files;
  } else if (!task.workspace) {
    const files: Files = {};
    for (const p of Object.keys(task.starter)) {
      if (ro.has(p)) continue;
      if (typeof incoming[p] === 'string') files[p] = incoming[p];
      else if (ip.files?.[p] !== undefined) files[p] = ip.files[p];
    }
    ip.files = files;
  } else {
    const p = getProgress();
    const ws = (p.workspaces[task.workspace] ??= { files: {}, updatedAt: '' });
    const local: Files = { ...(ip.files ?? {}) };
    for (const [path, content] of Object.entries(incoming)) {
      if (!(path in current) || ro.has(path) || typeof content !== 'string') continue;
      if (isTaskLocal(path)) local[path] = content;
      else ws.files[path] = content;
    }
    // Snapshot every non-local file so the workspace is complete from here on.
    for (const [path, content] of Object.entries(current)) {
      if (!isTaskLocal(path) && !ro.has(path) && !(path in ws.files)) ws.files[path] = content;
    }
    ws.updatedAt = new Date().toISOString();
    ip.files = local;
  }
  saveProgress();
}

/** Modern editors save independently; runs grade a snapshot without writing older code back. */
function executionFiles(task: TaskItem, body: { files?: Files; persist?: boolean }): Files {
  if (body.persist !== false) { saveFiles(task, body.files ?? {}); return taskFiles(task); }
  const files = taskFiles(task);
  const ro = new Set(readonlyPaths(task));
  for (const p of Object.keys(files)) if (!ro.has(p) && typeof body.files?.[p] === 'string') files[p] = body.files[p];
  return files;
}

function itemSummary(item: Item) {
  if (item.kind === 'lesson') {
    return {
      kind: item.kind,
      key: item.key,
      id: item.id,
      title: item.title,
      minutes: item.minutes,
      done: !!getProgress().lessons[item.key],
    };
  }
  const ip = peekItem(item.key);
  return {
    kind: item.kind,
    key: item.key,
    id: item.id,
    title: item.title,
    summary: item.summary,
    workspace: item.workspace,
    step: item.step,
    status: ip?.status ?? 'new',
    locked: isLocked(item),
  };
}

// ---------- API ----------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'blockfall' });
});

app.get('/api/update', async (_req, res) => {
  res.json(await updateStatus());
});

app.get('/api/curriculum', (_req, res) => {
  const c = curriculum();
  const p = getProgress();
  res.json({
    modules: c.modules.map((m) => ({
      id: m.id,
      number: m.number,
      title: m.title,
      part: m.part,
      stage: m.stage,
      summary: m.summary,
      items: m.items.map(itemSummary),
    })),
    lastVisited: p.lastVisited,
    settings: p.settings,
    progressRecovery: progressRecovery(),
  });
});

app.get('/api/items/:mod/:item', (req, res) => {
  const item = getItem(req);
  if (!item) return void res.status(404).json({ error: 'Not found' });
  const p = getProgress();
  const moved = p.lastVisited !== item.key;
  p.lastVisited = item.key;
  saveProgress();
  if (moved) emitActivity({ type: 'open', item });
  if (item.kind === 'lesson') {
    return void res.json({ ...itemSummary(item), body: item.body });
  }
  const ip = peekItem(item.key);
  const attempts = ip?.attempts ?? 0;
  res.json({
    ...itemSummary(item),
    env: item.env,
    instructions: item.instructions,
    focus: item.focus,
    readonly: readonlyPaths(item),
    preview: !!item.preview,
    files: taskFiles(item),
    hints: item.hints.slice(0, ip?.hintsShown ?? 0),
    hintCount: item.hints.length,
    needs: item.needs.map((key) => ({ key, title: curriculum().byKey.get(key)?.title ?? key })),
    attempts,
    lastResult: ip?.lastResult,
    solutionAvailable: solutionAvailable(ip),
    solutionRevealed: ip?.solutionRevealed ?? false,
  });
});

app.post('/api/items/:mod/:item/complete', (req, res) => {
  const item = getItem(req);
  if (!item || item.kind !== 'lesson') return void res.status(404).json({ error: 'Not found' });
  getProgress().lessons[item.key] = { doneAt: new Date().toISOString() };
  saveProgress();
  res.json({ ok: true });
});

app.post('/api/items/:mod/:item/save', (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  orderedSave(task.key, req.body.version, () => {
    saveFiles(task, req.body.files ?? {});
    flush();
    emitActivity({ type: 'save', item: task, files: req.body.files ?? {} });
  });
  res.json({ ok: true });
});

app.post('/api/items/:mod/:item/run', async (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  const files = executionFiles(task, req.body);
  const entry = Object.keys(files).find(isTaskLocal);
  const out = await runJob({
    mode: 'run',
    files,
    env: 'node',
    entry,
  });
  emitActivity({ type: 'run', item: task, out });
  res.json(out);
});

app.post('/api/items/:mod/:item/submit', async (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  const files = executionFiles(task, req.body);
  const out = await runJob({
    mode: 'test',
    files,
    tests: task.tests,
    env: task.env,
  });
  const ip = itemProgress(task.key);
  ip.attempts += 1;
  ip.lastResult = {
    passed: out.results.filter((r) => r.passed).length,
    total: out.results.length,
    at: new Date().toISOString(),
  };
  const firstPass = out.ok && ip.status !== 'passed';
  if (out.ok) {
    ip.status = 'passed';
    ip.passedAt ??= new Date().toISOString();
  }
  saveProgress();
  emitActivity({ type: 'submit', item: task, out, attempts: ip.attempts });
  res.json({
    ...out,
    firstPass,
    attempts: ip.attempts,
    solutionAvailable: solutionAvailable(ip),
  });
});

app.post('/api/items/:mod/:item/hint', (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  const ip = itemProgress(task.key);
  ip.hintsShown = Math.min(task.hints.length, ip.hintsShown + 1);
  saveProgress();
  emitActivity({ type: 'hint', item: task, shown: ip.hintsShown, total: task.hints.length, text: task.hints[ip.hintsShown - 1] ?? '' });
  res.json({ hints: task.hints.slice(0, ip.hintsShown) });
});

app.post('/api/items/:mod/:item/solution', (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  const ip = itemProgress(task.key);
  if (!solutionAvailable(ip)) {
    return void res.status(403).json({ error: 'Make at least 3 attempts first.' });
  }
  ip.solutionRevealed = true;
  saveProgress();
  emitActivity({ type: 'solution', item: task });
  res.json({ files: task.solution });
});

/** Reset one file to where this step started (starter for drills, reference-so-far for forge steps). */
app.post('/api/items/:mod/:item/reset', (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  const path = String(req.body.path ?? '');
  const base = task.base ? baseFiles(task) : taskStart(curriculum(), task);
  if (!(path in base)) return void res.status(400).json({ error: 'Unknown file' });
  if (req.body.persist === false) return void res.json({ path, content: base[path] });
  const ip = itemProgress(task.key);
  if (task.workspace && !isTaskLocal(path)) {
    const ws = getProgress().workspaces[task.workspace];
    if (ws) ws.files[path] = base[path];
  } else if (ip.files) {
    delete ip.files[path];
  }
  saveProgress();
  res.json({ path, content: base[path] });
});

app.post('/api/items/:mod/:item/preview', async (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  if (!task.preview) return void res.status(400).json({ error: 'This task has no preview' });
  const files = executionFiles(task, req.body);
  const out = await buildBrowserBundle(task.key, files, task.preview);
  res.json({ ...out, url: `/preview/${task.key}/?t=${Date.now()}` });
});

app.get('/preview/:mod/:item/', (req, res) => {
  res.type('html').send(previewHtml(`${req.params.mod}/${req.params.item}`, 'Preview'));
});
app.get('/preview/:mod/:item/bundle.:ext', (req, res) => {
  const b = getBundle(`${req.params.mod}/${req.params.item}`);
  if (req.params.ext === 'css') return void res.type('css').send(b?.css ?? '');
  res.type('js').send(b?.js ?? 'document.body.textContent = "Building the preview…"');
});

mountReviewWorkbench(app, { curriculum, readonlyPaths });

app.get('/api/review', (_req, res) => {
  res.json(reviewSession(curriculum(), getProgress()));
});

app.post('/api/review', (req, res) => {
  const { id, outcome } = req.body as { id?: string; outcome?: ReviewOutcome };
  if (!id || !outcome || !applyReview(curriculum(), getProgress(), id, outcome)) {
    return void res.status(400).json({ error: 'Unknown review card' });
  }
  saveProgress();
  res.json({ ok: true });
});

/** Nothing more to review today, whether the session finished or was declined. */
app.post('/api/review/rest', (_req, res) => {
  restReview(getProgress());
  saveProgress();
  res.json({ ok: true });
});

app.put('/api/settings', (req, res) => {
  const p = getProgress();
  p.settings = { ...p.settings, ...req.body };
  saveProgress();
  res.json(p.settings);
});

/** A file the student saves and can choose to send. Nothing leaves this machine on its own. */
app.get('/api/progress/export', (_req, res) => {
  res.attachment(`blockfall-progress-${new Date().toISOString().slice(0, 10)}.json`);
  res.send(JSON.stringify(exportProgress(curriculum(), getProgress()), null, 2));
});


app.post('/api/shutdown', (_req, res) => {
  res.json({ ok: true });
  setTimeout(() => shutdown(), 100);
});

// Stop-on-close, for the desktop shortcut. An open page says it is alive every few seconds, and says
// goodbye when its window closes. After a goodbye the server waits a moment, in case that was a reload
// or another window is still open, and then stops. If every page just vanishes (a crash, a killed
// browser), the silence stops it too. Without BLOCKFALL_STOP_ON_CLOSE both calls do nothing.
const STOP_ON_CLOSE = process.env.BLOCKFALL_STOP_ON_CLOSE === '1';
const GOODBYE_GRACE = 8_000; // a reloading page is back well within this
const SILENCE_LIMIT = 180_000; // a hidden page may only get to speak once a minute
let lastAlive = 0;
let goodbyeTimer: NodeJS.Timeout | null = null;

app.post('/api/alive', (_req, res) => {
  lastAlive = Date.now();
  if (goodbyeTimer) clearTimeout(goodbyeTimer);
  goodbyeTimer = null;
  res.json({ ok: true });
});

app.post('/api/goodbye', (_req, res) => {
  res.json({ ok: true });
  if (!STOP_ON_CLOSE) return;
  const saidAt = Date.now();
  if (goodbyeTimer) clearTimeout(goodbyeTimer);
  // Nobody spoke up since the goodbye: that was the last window.
  goodbyeTimer = setTimeout(() => {
    if (lastAlive <= saidAt) void shutdown();
  }, GOODBYE_GRACE);
});

if (STOP_ON_CLOSE) {
  setInterval(() => {
    // Only once a page has been seen at all: the launcher may take a while to open the window.
    if (lastAlive && Date.now() - lastAlive > SILENCE_LIMIT) void shutdown();
  }, 15_000).unref();
}

// ---------- AI mentor ----------

mountMentor(app, { curriculum, taskFiles, readonlyPaths });

app.use('/api', (error: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({ error: error.message });
});

// ---------- web UI ----------

async function mountWeb() {
  if (DEV) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      root: join(ROOT, 'web'),
      configFile: join(ROOT, 'web', 'vite.config.ts'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const dist = join(ROOT, 'dist', 'web');
    if (!existsSync(dist)) console.warn('[blockfall] dist/web missing — run `npm run build`');
    app.use(express.static(dist));
    app.get(/^\/(?!api|preview).*/, (_req, res) =>
      res.sendFile('index.html', { root: dist }),
    );
  }
}

async function shutdown() {
  flush();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

getProgress(); // Validate or recover learner data before accepting requests.
await cleanupRuns();
await mountWeb();
app.listen(PORT, '127.0.0.1', () => {
  console.log(`[blockfall] Blockfall on http://localhost:${PORT}${DEV ? ' (dev)' : ''}`);
});
