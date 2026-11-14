// Browser bundles for task previews: the learner's files plus the task's preview entry.
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import * as esbuild from 'esbuild';
import { readFile } from 'node:fs/promises';
import { guardLoops, LOOP_GUARD_RUNTIME } from './loop-guard.js';
import { ROOT } from './paths.js';
import { writeTree, type Files } from './runner.js';

const STAGE = join(ROOT, 'sandbox', 'stage.js');
/** The preview page's canvas set-up, shared by every drill (bundled in, since it runs in the browser). */
const stagePlugin: esbuild.Plugin = {
  name: 'blockfall-stage',
  setup(build) {
    build.onResolve({ filter: /^@blockfall\/stage$/ }, () => ({ path: STAGE }));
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
      const file = args.path.slice(root.length + 1).split('\\').join('/');
      return { contents: guardLoops(source, file), loader: 'js' };
    });
  },
};

const bundles = new Map<string, { js: string; css: string }>();

export async function buildBrowserBundle(key: string, files: Files, entry: string) {
  const dir = join(ROOT, '.runs', 'web-' + key.replace(/[^a-z0-9-]/gi, '_'));
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  await writeTree(dir, files);
  try {
    const result = await esbuild.build({
      absWorkingDir: dir,
      entryPoints: [entry],
      bundle: true,
      platform: 'browser',
      format: 'esm',
      jsx: 'automatic',
      write: false,
      outdir: join(dir, 'out'),
      sourcemap: 'inline',
      define: { 'process.env.NODE_ENV': '"development"' },
      logLevel: 'silent',
      plugins: [stagePlugin, loopGuardPlugin],
    });
    const js = result.outputFiles.find((f) => f.path.endsWith('.js'))?.text ?? '';
    const css = result.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
    bundles.set(key, { js, css });
    return { ok: true as const };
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
    rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

export function getBundle(key: string) {
  return bundles.get(key);
}

export function previewHtml(_key: string, title: string) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="./bundle.css">
<style>
  :root { color-scheme: dark; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
  html, body { height: 100%; }
  body { margin: 0; background: #0e1320; color: #c9d1e3; }
  .preview-error { margin: 10px; white-space: pre-wrap; color: #ffb4a8; font: 12px ui-monospace, Consolas, monospace; }
</style></head>
<body><div id="root"></div>
<script>
  // One message, not one per frame: a game loop that throws would otherwise fill the page.
  function showError(text) {
    let el = document.querySelector('.preview-error');
    if (!el) { el = document.createElement('pre'); el.className = 'preview-error'; (document.getElementById('root') || document.body).append(el); }
    el.textContent = text;
  }
  const told = (message) => (String(message).startsWith('The loop at line') ? message : 'Your code threw an error: ' + message);
  window.addEventListener('error', (e) => showError(told(e.error?.message || e.message)));
${LOOP_GUARD_RUNTIME}
  window.addEventListener('unhandledrejection', (e) => showError('Your code threw an error: ' + (e.reason?.message || e.reason)));
</script>
<script type="module" src="./bundle.js"></script></body></html>`;
}
