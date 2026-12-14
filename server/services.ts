import type { CourtBundle } from '../sandbox/court-host.mjs';
import { activeRun, runDirectory } from './progress.js';
import { readFileSync } from 'node:fs';
// Browser bundles for task previews: the learner's files plus the task's preview entry.
import { randomUUID } from 'node:crypto';
import { SourceMap } from 'node:module';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { Express, Request } from 'express';
import * as esbuild from 'esbuild';
import { guardLoops, LOOP_GUARD_RUNTIME } from './loop-guard.js';
import { ROOT } from './paths.js';
import { writeTree, type Files } from './runner.js';

const rehearsal = readFileSync(join(ROOT, 'sandbox', 'rehearsal.js'), 'utf8');
const STAGE = join(ROOT, 'sandbox', 'stage.js');
/** The preview page's canvas set-up, shared by every drill (bundled in, since it runs in the browser). */
const stagePlugin: esbuild.Plugin = {
  name: 'blockfall-stage',
  setup(build) {
    build.onResolve({ filter: /^@blockfall\/stage$/ }, () => ({ path: STAGE }));
    build.onResolve({ filter: /^@blockfall\/badge$/ }, () => ({ path: join(ROOT, 'sandbox', 'badge.js') }));
    build.onResolve({ filter: /^@blockfall\/art$/ }, () => ({
      path: join(ROOT, 'web', 'src', 'art', 'avatars.js'),
    }));
  },
};

/**
 * Every loop in the task's own files gets a check, so a loop that never ends is stopped with a
 * message instead of freezing the tab the learner is typing in (see loop-guard.ts).
 */
const loopGuardPlugin: esbuild.Plugin = {
  name: 'blockfall-loop-guard',
  setup(build) {
    const root = build.initialOptions.absWorkingDir!;
    build.onLoad({ filter: /\.(js|mjs)$/ }, async (args) => {
      if (!args.path.startsWith(root)) return null; // the stage, or a package
      const source = await readFile(args.path, 'utf8');
      const file = args.path
        .slice(root.length + 1)
        .split('\\')
        .join('/');
      return { contents: guardLoops(source, file), loader: 'js' };
    });
  },
};

// A separate program with its own global scope. Embed it as text so the
// same worker runs in a preview, a detached window and a local HTML export.
// The child build does not resolve @blockfall/planner again.
// The player can explain which of the learner's libraries it imported.
// Keep these lists local to a single build, including nested planner and server builds.
function rememberInputs(build: esbuild.BuildResult, inputs?: Set<string>) {
  if (!inputs || !build.metafile) return;
  for (const path of Object.keys(build.metafile.inputs)) inputs.add(path.replaceAll('\\', '/'));
}

const plannerPlugin = (inputs?: Set<string>): esbuild.Plugin => ({
  name: 'blockfall-planner',
  setup(build) {
    build.onResolve({ filter: /^@blockfall\/planner$/ }, () => ({
      path: 'src/planner.js',
      namespace: 'planner',
    }));
    build.onLoad({ filter: /.*/, namespace: 'planner' }, async ({ path }) => {
      try {
        const worker = await esbuild.build({
          absWorkingDir: build.initialOptions.absWorkingDir,
          metafile: !!inputs,
          entryPoints: [path],
          minify: build.initialOptions.minify,
          logLevel: 'silent',
          platform: 'browser',
          format: 'iife',
          bundle: true,
          write: false,
          banner: { js: 'function showError(message) { throw new Error(message); }' + LOOP_GUARD_RUNTIME },
          plugins: [loopGuardPlugin],
        });
        rememberInputs(worker, inputs);
        return { contents: worker.outputFiles[0].text, loader: 'text' };
      } catch (err) {
        if ((err as esbuild.BuildFailure).errors) return { errors: (err as esbuild.BuildFailure).errors };
        throw err;
      }
    });
  },
});

interface Bundle {
  id: string;
  order: number;
  js: string;
  css: string;
  court?: CourtBundle;
}

/** Connections use the exact version that built the client in this tab.
 * The public preview routes never serve the server program or saved league. */
export function findCourt(id: string) {
  for (const history of bundles.values()) {
    const result = history.find((b) => b.id === id);
    if (result) return result.court;
  }
}

async function compileCourt(dir: string, key: string, inputs?: Set<string>): Promise<CourtBundle> {
  const built = await esbuild.build({
    absWorkingDir: dir,
    entryPoints: ['court.js'],
    bundle: true,
    metafile: !!inputs,
    write: false,
    logLevel: 'silent',
    platform: 'neutral',
    format: 'esm',
    target: 'es2022',
    banner: { js: 'function showError(message) { throw new Error(message); }' + LOOP_GUARD_RUNTIME },
    plugins: [loopGuardPlugin],
  });
  rememberInputs(built, inputs);
  // Keys come from the curriculum. Review attempts keep their own table.
  const file = join(runDirectory(), 'leagues', key.replace(/[^a-z0-9-]+/gi, '-') + '.json');
  return { source: built.outputFiles[0].text, file };
}
const bundles = new Map<string, Bundle[]>();
let order = 0;
const MAX_CHARS = 32 * 1024 * 1024;
let chars = 0;
const sizeOf = (b: Bundle) => b.js.length + b.css.length + (b.court?.source.length ?? 0);

/** Bound the entire preview cache, including review tabs. Evict a single old
 * build at a time so visiting many drills doesn't evict a whole active tab. */
function remember(key: string, incoming: Bundle) {
  const history = bundles.get(key) ?? [];
  history.push(incoming);
  chars += sizeOf(incoming);
  // Iframes load HTML, CSS and JS separately. Preserve the build that just
  // finished, even when another request for the same drill finished first.
  history.sort((a, b) => b.order - a.order);
  if (history.length > 8) {
    const [removed] = history.splice(
      history.findLastIndex((b) => b !== incoming),
      1,
    );
    chars -= sizeOf(removed);
  }
  bundles.set(key, history);
  while (chars > MAX_CHARS) {
    let candidate: Bundle | undefined;
    let owner = '';
    for (const [id, builds] of bundles) {
      const oldest = builds.findLast((b) => b !== incoming);
      if (oldest && (!candidate || oldest.order < candidate.order)) {
        candidate = oldest;
        owner = id;
      }
    }
    if (!candidate) break;
    const list = bundles.get(owner)!;
    list.splice(list.indexOf(candidate), 1);
    if (!list.length) bundles.delete(owner);
    chars -= sizeOf(candidate);
  }
}

export async function buildBrowserBundle(key: string, files: Files, entry: string, inputs?: Set<string>) {
  const requested = ++order;
  // Samples run a curated game without exposing a source map or sharing
  // local records, personal bests or server storage with graded projects.
  const sample = key.startsWith('sample/');
  const profile = (sample ? 'sample-' : key.includes('/bug-') ? 'hunt-' : '') + activeRun().id;
  const runs = join(ROOT, '.runs');
  await mkdir(runs, { recursive: true });
  const dir = await mkdtemp(join(runs, 'web-'));
  try {
    await writeTree(dir, files);
    const result = await esbuild.build({
      absWorkingDir: dir,
      entryPoints: [entry],
      bundle: true,
      platform: 'browser',
      format: 'esm',
      jsx: 'automatic',
      write: false,
      outdir: join(dir, 'out'),
      sourcemap: sample ? false : 'inline',
      minify: sample,
      define: { 'process.env.NODE_ENV': '"development"', __BLOCKFALL_PROFILE__: JSON.stringify(profile) },
      logLevel: 'silent',
      plugins: [stagePlugin, plannerPlugin(inputs), loopGuardPlugin],
      metafile: !!inputs,
    });
    rememberInputs(result, inputs);
    const js = result.outputFiles.find((f) => f.path.endsWith('.js'))?.text ?? '';
    const css = result.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
    const id = randomUUID();
    const court = Object.hasOwn(files, 'court.js') ? await compileCourt(dir, key, inputs) : undefined;
    remember(key, { id, order: requested, js, css, court });
    return { ok: true as const, version: id, url: `/preview/${key}/?v=${id}` };
  } catch (err) {
    const e = err as { errors?: esbuild.Message[]; message: string };
    return {
      ok: false as const,
      compileErrors: (e.errors ?? []).map((m) => ({
        file: (m.location?.file ?? '').replace(/\\/g, '/'),
        line: m.location?.line ?? 0,
        column: m.location?.column ?? 0,
        text: m.text,
        lineText: m.location?.lineText,
      })),
    };
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 50 }).catch((error) =>
      console.warn('[blockfall] Could not remove preview build:', dir, error.message),
    );
  }
}

export function getBundle(key: string, version?: string) {
  const history = bundles.get(key);
  return version === undefined ? history?.[0] : history?.find((b) => b.id === version);
}

/** Map an error in THIS bundle to an editor file. The guard adds no lines
 * but can insert text within a line, so avoid claiming a precise column. */
export function previewLine(js: string, line: number, column: number) {
  if (!Number.isSafeInteger(line) || line < 1 || !Number.isSafeInteger(column) || column < 1) return;
  const prefix = '//# sourceMappingURL=data:application/json;base64,';
  const at = js.lastIndexOf(prefix);
  if (at < 0) return;
  try {
    const encoded = js.slice(at + prefix.length).trim();
    const map = new SourceMap(JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')));
    const point = map.findEntry(line - 1, column - 1);
    if (
      !('originalSource' in point) ||
      !point.originalSource?.startsWith('../') ||
      point.generatedLine !== line - 1
    )
      return;
    const file = point.originalSource.slice(3);
    if (!/^[a-zA-Z0-9._/-]+$/.test(file) || file.split('/').some((p) => !p || p === '..' || p === '.'))
      return;
    return { file, line: point.originalLine + 1 };
  } catch {
    return;
  }
}

export function mountPreviewRoutes(app: Express, group: '' | 'review' | 'sample' = '') {
  const keyPrefix = group ? group + '/' : '';
  const prefix = '/preview/' + keyPrefix + ':mod/:item/';
  function lookup(req: Request) {
    const key = keyPrefix + req.params.mod + '/' + req.params.item;
    // The version is part of the address. Never fall back to another tab's
    // or another run's latest edit when the requested version is missing.
    return typeof req.query.v === 'string' ? getBundle(key, req.query.v) : undefined;
  }
  app.get(prefix, (req, res) => {
    const bundle = lookup(req);
    res.set('Cache-Control', 'no-store').type('html');
    if (!bundle)
      return void res.send(
        '<!doctype html><p>Open the drill and choose Restart preview to rebuild this game.</p>',
      );
    const lab = group !== 'sample' && req.query.rehearsal === '1' && /^m0[1-9]$/.test(String(req.params.mod));
    res.send(
      previewHtml(
        group === 'sample' ? 'Blockfall · Course demo' : group ? 'Review preview' : 'Preview',
        bundle.id,
        lab ? bundle : undefined,
      ),
    );
  });
  if (group !== 'sample')
    app.get(prefix + 'location', (req, res) => {
      const bundle = lookup(req);
      const where = bundle && previewLine(bundle.js, Number(req.query.line), Number(req.query.column));
      res.set('Cache-Control', 'no-store').json(where ?? null);
    });
  app.get(prefix + 'bundle.:ext', (req, res) => {
    const bundle = lookup(req);
    if (!bundle) return void res.status(410).send('This preview expired. Restart it from the editor.');
    res.set('Cache-Control', req.query.v ? 'private, max-age=3600, immutable' : 'no-store');
    if (req.params.ext === 'css') res.type('css').send(bundle.css);
    else if (req.params.ext === 'js') res.type('js').send(bundle.js);
    else res.sendStatus(404);
  });
}

export function standalone(bundle: Bundle) {
  // Inline the assets, remove local source maps and keep the game clock live.
  const shell = previewHtml('Blockfall · My build', 'standalone', undefined, true);
  const base64 = (asset: string) =>
    Buffer.from(asset.replace(/(?:\/\/[#@]|\/\*#) sourceMappingURL=data:[^\n]+/g, '')).toString('base64');
  const html = shell
    .replace('__BUNDLE_CSS__', base64(bundle.css))
    .replace('__BUNDLE_JS__', base64(bundle.js));
  return { shell, html };
}

function previewHtml(title: string, version: string, copy?: Bundle, offline = false) {
  // Only an already-built learner preview is copied. A pinned frame stays playable after
  // the rolling bundle cache expires, without writing to disk or unlocking an answer.
  const css = offline
    ? 'data:text/css;base64,__BUNDLE_CSS__'
    : copy
      ? 'data:text/css;base64,' + Buffer.from(copy.css).toString('base64')
      : './bundle.css?v=' + version;
  const js = offline
    ? 'data:text/javascript;base64,__BUNDLE_JS__'
    : copy
      ? 'data:text/javascript;base64,' + Buffer.from(copy.js).toString('base64')
      : './bundle.js?v=' + version;
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="${css}">
<style>
  :root { color-scheme: dark; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
  html, body { height: 100%; }
  body { margin: 0; background: #0e1320; color: #c9d1e3; }
  .preview-error { margin: 10px; white-space: pre-wrap; color: #ffb4a8; font: 12px ui-monospace, Consolas, monospace; }
</style></head>
<body><div id="root"></div>
<script>
  // A live game can print on every frame. Bound both the frame budget and the transcript.
  const forward = (level, text, point) => {
    if (parent !== window && location.origin!=='null' && '${version}'!=='standalone') parent.postMessage({ build: '${version}', level, text: String(text).slice(0, 2000), point }, location.origin);
  };
  let logCount = 0;
  for (const level of ['log', 'info', 'warn', 'error']) {
    const original = console[level].bind(console);
    console[level] = (...values) => {
      if (logCount >= 150) return;
      original(...values);
      const message = values.map((value) => {
        try {
          if (value instanceof Error) return value.message;
          if (value && typeof value === 'object') return JSON.stringify(value);
          return String(value);
        } catch { return '[object]'; }
      }).join(' ');
      forward(level, message);
      if (++logCount === 150) forward('warn', 'Log limit reached. Restart the preview to resume.');
    };
  }
  // One message, not one per frame: a game loop that throws would otherwise fill the page.
  function showError(text, point) {
    let el = document.querySelector('.preview-error');
    if (!el) forward('crash', text, point);
    if (!el) { el = document.createElement('pre'); el.className = 'preview-error'; (document.getElementById('root') || document.body).append(el); }
    el.textContent = text;
  }
  const told = (message) => (String(message).startsWith('The loop at line') ? message : 'Your code threw an error: ' + message);
  function crashAt(error, event) {
    const link = 'bundle.js?v=${version}';
    if(event?.filename?.endsWith(link) && event.lineno)
      return {line:event.lineno, column:event.colno || 1};
    const rest = String(error?.stack ?? '').split(link + ':')[1];
    if (!rest) return;
    const parts = rest.match(/^(\\d+):(\\d+)/);
    if (parts) return {line:Number(parts[1]), column:Number(parts[2])};
  }
  window.addEventListener('error', (e) => showError(told(e.error?.message || e.message),crashAt(e.error,e)));
${LOOP_GUARD_RUNTIME}
  window.addEventListener('unhandledrejection', (e) => showError('Your code threw an error: ' + (e.reason?.message || e.reason),crashAt(e.reason)));
</script>
${copy ? `<script>${rehearsal}</script>` : ''}
<script type="module" src="${js}" onerror="showError('This preview could not load. Choose Restart preview in the editor.')"></script></body></html>`;
}
