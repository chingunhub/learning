import { hintState, openHint } from './hints.js';
import { versionShelf, versionFiles } from './versions.js';
import { courseSearch } from './course-search.js';
import { pointToChecks } from './check-links.js';
import { tours } from '../shared/tours.js';
import { compileTrace } from './trace.js';
import { assemble } from './build-parts.js';
import { playBuild, downloadBuild, prepareBuild } from './portfolio.js';
import express, { type Request, type Response, type NextFunction } from 'express';
import { existsSync, watch } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { join } from 'node:path';
import {
  loadCurriculum,
  taskStart,
  taskSolution,
  isTaskLocal,
  type Curriculum,
  type TaskItem,
  type Item,
} from './content.js';
import {
  runDirectory,
  activeRun,
  findRun,
  allRuns,
  startRun,
  withRun,
  flushAll,
  getProgress,
  itemProgress,
  peekItem,
  saveProgress,
  flush,
  solutionAvailable,
  progressRecovery,
} from './progress.js';
import { mountReviewWorkbench } from './review-workbench.js';
import { createSaveOrder } from './save-order.js';
import { checkpointInfo, forgeFiles, saveForgeFiles, taskLocked } from './workspace.js';
import { exportProgress } from './progress-export.js';
import { applyReview, restReview, reviewSession, type ReviewOutcome } from './review.js';
import { runJob, cleanupRuns, type Files } from './runner.js';
import { installCourts } from '../sandbox/court-host.mjs';
import { buildBrowserBundle, mountPreviewRoutes, findCourt } from './services.js';
import { PORT, ROOT, CONTENT_DIR } from './paths.js';
import { mountMentor } from './mentor/routes.js';
import { updateStatus } from './update.js';
import { emitActivity } from './mentor/activity.js';

const DEV = process.argv.includes('--dev');
let loaded: Curriculum = loadCurriculum();
// A single request can ask for the curriculum many times. Re-reading hundreds
// of files for each lookup used to stall typing, previews and voice updates.
let dirty = false,
  alwaysRead = false;
if (DEV) {
  try {
    const watcher = watch(CONTENT_DIR, { recursive: true, persistent: false }, () => {
      dirty = true;
    });
    watcher.on('error', () => {
      alwaysRead = true;
      watcher.close();
    });
  } catch {
    alwaysRead = true;
  }
}
function curriculum() {
  if (dirty || alwaysRead) {
    loaded = loadCurriculum();
    dirty = false;
  }
  return loaded;
}

const app = express();
// Share the chosen loopback port with Vite. Two local projects can run side by side.
const server = createHttpServer(app);
const courts = installCourts(server, findCourt);
const orderedSave = createSaveOrder();
app.use(express.json({ limit: '5mb' }));
app.use('/api', (req, res, next) => {
  const id = req.query.run ?? 'main';
  const run = typeof id === 'string' ? findRun(id) : undefined;
  if (!run)
    return void res
      .status(404)
      .json({ error: 'This learning run is unavailable. Return to your original run.' });
  withRun(run, next);
});
app.post('/api/find', (req, res) => {
  const { text, stage, more } = req.body ?? {};
  res.json(courseSearch(curriculum(), typeof text === 'string' ? text : '', Number(stage), more === true));
});
app.get('/api/learning-runs', (_req, res) => res.json(allRuns()));
app.post('/api/learning-runs', (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 42)
    return void res.status(400).json({ error: 'Choose a name of 1–42 characters.' });
  if (allRuns().some((run) => run.name.toLowerCase() === name.toLowerCase()))
    return void res.status(409).json({ error: 'There is already a run with that name.' });
  res.json(startRun(name));
});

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
  if (isLocked(item)) {
    res
      .status(409)
      .json({ error: 'Finish the preceding drill or choose Unlock all drills before working on this step.' });
    return null;
  }
  return item;
}

/**
 * Read-only paths for a forge step: every provided file declared by any step of its workspace.
 * Provided paths are consistent throughout the workspace, including previously saved projects.
 */
function readonlyPaths(task: TaskItem): string[] {
  const workspace = task.workspace ?? task.base;
  if (!workspace) return task.readonly;
  const steps = curriculum().workspaces.get(workspace) ?? [];
  return [...new Set([...steps.flatMap((s) => s.readonly), ...task.readonly])];
}

function isLocked(task: TaskItem): boolean {
  return taskLocked(curriculum(), getProgress(), task);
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
  return forgeFiles(curriculum(), getProgress(), task, new Set(readonlyPaths(task)));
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
    saveForgeFiles(curriculum(), getProgress(), task, ip, current, incoming, ro);
  }
  saveProgress();
}

/** Modern editors save independently; runs grade a snapshot without writing older code back. */
function executionFiles(task: TaskItem, body: { files?: Files; persist?: boolean }): Files {
  if (body.persist !== false) {
    saveFiles(task, body.files ?? {});
    return taskFiles(task);
  }
  const files = taskFiles(task);
  const ro = new Set(readonlyPaths(task));
  for (const p of Object.keys(files))
    if (!ro.has(p) && typeof body.files?.[p] === 'string') files[p] = body.files[p];
  return files;
}

function itemSummary(item: Item, cur: Curriculum = curriculum()) {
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
    unlockAfter: item.unlockAfter,
    status: ip?.status ?? 'new',
    locked: taskLocked(cur, getProgress(), item),
  };
}

// ---------- API ----------

// A trace runs an editable example in the browser. It never saves a file,
// counts an attempt, loads an answer or reads the learner's project on disk.
app.post('/api/trace', async (req, res) => {
  const { example, files = {}, focus = [] } = req.body ?? {};
  if (
    typeof example !== 'string' ||
    example.length > 16_384 ||
    !files ||
    typeof files !== 'object' ||
    Array.isArray(files) ||
    Object.keys(files).length > 512 ||
    !Array.isArray(focus) ||
    focus.length > 12 ||
    !focus.every((f) => typeof f === 'string')
  )
    return void res.status(400).json({ error: 'Choose a short example and up to twelve files.' });
  res.set('Cache-Control', 'no-store').json(await compileTrace(example, files, focus));
});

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
      items: m.items.map((item) => itemSummary(item, c)),
      hunt: m.hunt && itemSummary(m.hunt, c),
    })),
    lastVisited: p.lastVisited,
    learningRun: activeRun(),
    settings: p.settings,
    progressRecovery: progressRecovery(),
  });
});

app.get('/api/items/:mod/:item', (req, res) => {
  const item = getItem(req);
  if (!item) return void res.status(404).json({ error: 'Not found' });
  const p = getProgress();
  // Reading a lesson beside a drill must leave Continue and the mentor
  // conversation pointing to the active editor.
  if (!(item.kind === 'lesson' && req.query.reference === '1') && p.lastVisited !== item.key) {
    p.lastVisited = item.key;
    saveProgress();
    emitActivity({ type: 'open', item }, req.get('x-blockfall-desk'));
  }
  if (item.kind === 'lesson') {
    return void res.json({ ...itemSummary(item), body: item.body });
  }
  const ip = peekItem(item.key);
  const attempts = ip?.attempts ?? 0;
  res.json({
    ...itemSummary(item),
    env: item.env,
    instructions: item.instructions,
    parts: item.parts,
    focus: item.focus,
    example: isLocked(item) ? undefined : item.example,
    readonly: readonlyPaths(item),
    preview: !!item.preview,
    checkpoint: checkpointInfo(curriculum(), p, item),
    files: isLocked(item) ? {} : taskFiles(item),
    ...hintState(item, ip),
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
  getProgress().lessons[item.key] ??= { doneAt: new Date().toISOString() };
  saveProgress();
  res.json({ ok: true });
});

app.post('/api/items/:mod/:item/save', (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  orderedSave(activeRun().id + '/' + task.key, req.body.files ?? {}, req.body.version, (accepted) => {
    saveFiles(task, accepted);
    flush();
    emitActivity({ type: 'save', item: task, files: accepted }, req.get('x-blockfall-desk'));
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
  emitActivity({ type: 'run', item: task, out }, req.get('x-blockfall-desk'));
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
  pointToChecks(task, out);
  const ip = itemProgress(task.key);
  ip.attempts += 1;
  ip.lastResult = {
    passed: out.results.filter((r) => r.passed).length,
    total: out.results.length,
    at: new Date().toISOString(),
  };
  const firstPass = out.ok && ip.status !== 'passed';
  let versionWarning: string | undefined;
  if (out.ok) {
    ip.status = 'passed';
    ip.passedAt ??= new Date().toISOString();
    // Preserve the exact code that passed. Edits can arrive during grading.
    try {
      const ro = new Set(readonlyPaths(task));
      versionShelf(runDirectory(), task.key).add(
        'passed',
        Object.fromEntries(Object.entries(files).filter(([p]) => !ro.has(p))),
      );
    } catch {
      versionWarning =
        'Your tests passed. Blockfall couldn’t keep a separate copy of this version. Check the Versions panel.';
    }
  }
  saveProgress();
  emitActivity({ type: 'submit', item: task, out, attempts: ip.attempts }, req.get('x-blockfall-desk'));
  res.json({
    ...out,
    firstPass,
    versionWarning,
    attempts: ip.attempts,
    solutionAvailable: solutionAvailable(ip),
  });
});

app.route('/api/items/:mod/:item/versions').get(versions).post(versions).delete(versions);
function versions(req: Request, res: Response) {
  const task = asTask(req, res);
  if (!task) return;
  res.set('Cache-Control', 'no-store');
  const ro = new Set(readonlyPaths(task));
  const editable = new Set(Object.keys(taskFiles(task)).filter((p) => !ro.has(p)));
  const shelf = versionShelf(runDirectory(), task.key);
  try {
    let saved;
    if (req.method === 'POST') {
      const { kind, files, name } = req.body ?? {};
      if (kind !== 'named' && kind !== 'backup')
        return void res.status(400).json({ error: 'Choose a named version or a restore point.' });
      if (!files || Array.isArray(files) || typeof files !== 'object')
        return void res.status(400).json({ error: 'Expected project files.' });
      const safe = versionFiles(files, editable);
      if (Object.keys(safe).length !== editable.size)
        return void res
          .status(409)
          .json({ error: 'This drill has changed. Reload before saving a version.' });
      saved = shelf.add(kind, safe, typeof name === 'string' ? name : '');
    } else if (req.method === 'DELETE') {
      saved = shelf.forget(req.body?.id);
    } else saved = shelf.list();
    res.json(saved.map((v) => ({ ...v, files: versionFiles(v.files, editable) })));
  } catch (e) {
    res.status(409).json({ error: (e as Error).message });
  }
}

app.post('/api/items/:mod/:item/hint', (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  const ip = itemProgress(task.key);
  const opened = openHint(task, ip, req.body?.index);
  if (!opened) return void res.status(400).json({ error: 'Choose an available hint.' });
  if (opened.changed) {
    saveProgress();
    emitActivity(
      {
        type: 'hint',
        item: task,
        shown: opened.index + 1,
        total: task.hints.length,
        text: task.hints[opened.index],
      },
      req.get('x-blockfall-desk'),
    );
  }
  res.json(hintState(task, ip));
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
  emitActivity({ type: 'solution', item: task }, req.get('x-blockfall-desk'));
  res.json({ files: task.solution });
});

/** Reset one file to where this step started (starter for drills, reference-so-far for forge steps). */
app.post('/api/items/:mod/:item/reset', (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  const path = String(req.body.path ?? '');
  const base = task.base ? baseFiles(task) : taskStart(curriculum(), task);
  if (!Object.hasOwn(base, path) || readonlyPaths(task).includes(path))
    return void res.status(400).json({ error: 'Unknown editable file' });
  if (req.body.persist === false) return void res.json({ path, content: base[path] });
  saveFiles(task, { [path]: base[path] });
  res.json({ path, content: base[path] });
});

app.post('/api/items/:mod/:item/preview', async (req, res) => {
  const task = asTask(req, res);
  if (!task) return;
  if (!task.preview) return void res.status(400).json({ error: 'This task has no preview' });
  const files = executionFiles(task, req.body);
  const out = await buildBrowserBundle(task.key, files, task.preview);
  res.json(out);
});

// The player and its exported ZIP always use the same source selection.
app.route('/api/builds/:mod/:item').get(serveBuild).post(serveBuild);
async function serveBuild(req: Request, res: Response) {
  const task = asTask(req, res);
  if (!task) return;
  if (!task.preview || peekItem(task.key)?.status !== 'passed')
    return void res.status(409).json({ error: 'Pass this drill first.' });
  res.set('Cache-Control', 'no-store');
  const use =
    req.method === 'POST'
      ? (req.body?.use ?? [])
      : typeof req.query.use === 'string'
        ? req.query.use.split(',').filter(Boolean)
        : [];
  if (!Array.isArray(use) || use.some((v) => typeof v !== 'string'))
    return void res.status(400).json({ error: 'Choose a list of course libraries.' });
  try {
    const project = assemble(curriculum(), getProgress(), task, taskFiles(task), use);
    const { files, inputs } = project;
    if (req.method === 'POST') {
      const out = await prepareBuild(task, files, inputs);
      res.json({ url: out.url, parts: project.report() });
    } else if (req.query.download === '1') {
      const archive = await downloadBuild(task, files, project);
      res.attachment('blockfall-' + task.moduleId + '-' + task.id + '.zip').send(archive);
    } else {
      const { html, room } = await playBuild(task, files);
      if (room) return void res.redirect(room);
      res.type('html').send(html);
    }
  } catch (error) {
    const message = 'The latest code needs attention. ' + (error as Error).message;
    if (req.method === 'POST') res.status(422).json({ error: message });
    else res.status(422).type('text').send(message);
  }
}

const samples = new Set(
  Object.values(tours)
    .flat()
    .map((demo) => demo.key),
);
app.post('/api/demos/:mod/:item', async (req, res) => {
  const item = getItem(req);
  if (!item || item.kind === 'lesson' || !item.preview || !samples.has(item.key)) {
    return void res.status(404).json({ error: 'This course demo is unavailable.' });
  }
  const built = await buildBrowserBundle(
    'sample/' + item.key,
    taskSolution(curriculum(), item),
    item.preview,
  );
  if (!built.ok)
    return void res.status(422).json({ error: 'This example could not be prepared. Try another demo.' });
  res.json({ url: built.url });
});

mountPreviewRoutes(app);
mountPreviewRoutes(app, 'sample');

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
  if (
    !req.body ||
    typeof req.body !== 'object' ||
    Array.isArray(req.body) ||
    ('unlockAll' in req.body && typeof req.body.unlockAll !== 'boolean')
  ) {
    return void res.status(400).json({ error: 'Expected settings with a boolean unlockAll option.' });
  }
  if ('unlockAll' in req.body) p.settings.unlockAll = req.body.unlockAll;
  saveProgress();
  res.json(p.settings);
});

/** A file the student saves and can choose to send. Nothing leaves this machine on its own. */
app.get('/api/progress/export', (_req, res) => {
  res.attachment(`blockfall-progress-${new Date().toISOString().slice(0, 10)}.json`);
  res.send(JSON.stringify(exportProgress(curriculum(), getProgress()), null, 2));
});

app.post('/api/shutdown', (_req, res) => {
  flush();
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

mountMentor(app, { curriculum, taskFiles: (task) => (isLocked(task) ? {} : taskFiles(task)), readonlyPaths });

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
      server: { middlewareMode: true, hmr: { server } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const dist = join(ROOT, 'dist', 'web');
    if (!existsSync(dist)) console.warn('[blockfall] dist/web missing — run `npm run build`');
    app.use(express.static(dist));
    app.get(/^\/(?!api|preview).*/, (_req, res) => res.sendFile('index.html', { root: dist }));
  }
}

function shutdown() {
  try {
    flushAll();
  } catch (error) {
    console.error('[blockfall] Staying open to retry saving progress.', error);
    return;
  }
  courts.close();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

getProgress(); // Validate or recover learner data before accepting requests.
await cleanupRuns();
await mountWeb();
server.listen(PORT, '127.0.0.1', () => {
  const address = server.address();
  const listening = address && typeof address === 'object' ? address.port : PORT;
  console.log(`[blockfall] Blockfall on http://localhost:${listening}${DEV ? ' (dev)' : ''}`);
});
