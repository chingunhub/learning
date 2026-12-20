// Blockfall launcher: build the interface if it's stale, start the server, then open the app in its own window.
// `npm run app`. `-- stop` stops the server, and `-- --no-open` skips the window.
// `-- --stop-on-close` (what the desktop shortcut uses) makes the server stop itself once the window is closed.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync } from 'node:fs';
import { join } from 'node:path';
import {
  MIN_NODE,
  ROOT,
  appBrowsers,
  background,
  canBuild,
  isBlockfallUp,
  isInstalled,
  loadPaths,
  nodeIsNewEnough,
  portInUse,
  uiIsStale,
  useInstallLayout,
} from './app-lib.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function waitFor(ready, seconds) {
  const deadline = Date.now() + seconds * 1000;
  let interval = 40;
  while (Date.now() < deadline) {
    if (await ready()) return true;
    await sleep(interval);
    interval = Math.min(400, interval + 10);
  }
  return false;
}

function buildUi() {
  if (isInstalled() && existsSync(join(ROOT, 'dist', 'web', 'index.html'))) return;
  if (!uiIsStale()) return;
  if (!canBuild() && existsSync(join(ROOT, 'dist', 'web', 'index.html'))) return;
  const vite = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!existsSync(vite)) fail('Packages are missing. Run "npm ci" in this folder first.');
  console.log('Building the interface (about 20 seconds)…');
  const args = [vite, 'build', '--config', 'web/vite.config.ts'];
  const { status } = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'ignore', windowsHide: true });
  if (status !== 0)
    fail('The interface could not be built. Run "npm run build" to see why.');
}

function startServer(paths) {
  const out = openSync(join(paths.DATA_DIR, 'server.log'), 'w');
  const err = openSync(join(paths.DATA_DIR, 'server.err.log'), 'w');
  const args = isInstalled() && existsSync(join(ROOT, 'dist', 'desktop.mjs'))
    ? ['--enable-source-maps', 'dist/desktop.mjs']
    : ['--import', 'tsx', 'server/main.ts'];
  background(process.execPath, args, {
    cwd: ROOT,
    env: {
      ...process.env,
      BLOCKFALL_LAUNCH_TIME: String(Math.round(performance.timeOrigin)),
      BLOCKFALL_STOP_ON_CLOSE: STOP_ON_CLOSE ? '1' : '0',
    },
    stdio: ['ignore', out, err],
  });
}

function openWindow(url) {
  // Own window, no tabs or address bar. Fall back to the default browser.
  const browser = appBrowsers().find((path) => existsSync(path));
  if (browser) background(browser, ['--app=' + url, '--window-size=1500,940']);
  else if (process.platform === 'win32') background('cmd.exe', ['/c', 'start', '', url]);
  else background(process.platform === 'darwin' ? 'open' : 'xdg-open', [url]);
}

const STOP_ON_CLOSE = !process.argv.includes('--no-open') || process.argv.includes('--stop-on-close');

if (!nodeIsNewEnough()) fail(`Blockfall needs Node ${MIN_NODE} or newer, and this is ${process.version}.`);
useInstallLayout();
const paths = await loadPaths();
const url = `http://127.0.0.1:${paths.PORT}/`;

if (process.argv.includes('stop')) {
  if (await isBlockfallUp(paths.PORT)) {
    try {
      const response = await fetch(url + 'api/shutdown', { method: 'POST', signal: AbortSignal.timeout(10000) });
      if (!response.ok) fail('Blockfall could not save progress before stopping. Check the server log and retry.');
    } catch (error) {
      fail('Could not reach Blockfall to stop it: ' + error.message);
    }
    if (!(await waitFor(async () => !(await isBlockfallUp(paths.PORT)), 10)))
      fail('Blockfall is still running. Check the server log before restarting.');
  }
  process.exit(0);
}

if (!(await isBlockfallUp(paths.PORT))) {
  if (await portInUse(paths.PORT))
    fail(`Port ${paths.PORT} is in use by another program. Close it, or set BLOCKFALL_PORT to another port.`);
  mkdirSync(paths.DATA_DIR, { recursive: true });
  buildUi();
  startServer(paths);
  if (!(await waitFor(() => isBlockfallUp(paths.PORT), 40)))
    fail(`The Blockfall server didn't start. See ${join(paths.DATA_DIR, 'server.err.log')}`);
}
console.log('Blockfall is running at ' + url);
if (!process.argv.includes('--no-open')) openWindow(url);
