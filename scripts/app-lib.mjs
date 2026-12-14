// What the launcher and `npm run doctor` share. No dependencies: this runs before anything else is known to work.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { createConnection } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const MIN_NODE = 24;

export const nodeIsNewEnough = (version = process.versions.node) => Number(version.split('.')[0]) >= MIN_NODE;

/** The server's own settings. Node runs this small file directly, so it needs a Node that can, and not tsx. */
export const loadPaths = () => import('../server/paths.ts');

export const isInstalled = (root = ROOT) => existsSync(join(root, 'installed.json'));

/** An installed copy keeps progress beside the program folder, which an update replaces. */
export function useInstallLayout({ root = ROOT, env = process.env } = {}) {
  if (isInstalled(root)) env.BLOCKFALL_DATA ??= join(root, '..', 'data');
}

/** An installed copy has a finished build and no vite, so it never rebuilds. */
export const canBuild = (root = ROOT) => existsSync(join(root, 'node_modules', 'vite', 'bin', 'vite.js'));

/** Whether anything is listening on the port. */
export function portInUse(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = createConnection({ host, port });
    const done = (used) => {
      socket.destroy();
      resolve(used);
    };
    socket.setTimeout(1500, () => done(true));
    socket.on('connect', () => done(true));
    socket.on('error', () => done(false));
  });
}

/** True only for a Blockfall server: another app on the same port must not be mistaken for it. */
export async function isBlockfallUp(port) {
  try {
    const response = await fetch('http://127.0.0.1:' + port + '/api/health', { signal: AbortSignal.timeout(2000) });
    if (!response.ok) return false;
    const body = await response.json();
    return body.ok === true && body.app === 'blockfall';
  } catch {
    return false;
  }
}

function newest(path) {
  if (!existsSync(path)) return 0;
  const stat = statSync(path);
  if (!stat.isDirectory()) return stat.mtimeMs;
  return Math.max(0, ...readdirSync(path).map((name) => newest(join(path, name))));
}

/** A `git pull` must not keep serving the old UI, so any source newer than the build counts. */
export function uiIsStale(root = ROOT) {
  const built = join(root, 'dist', 'web', 'index.html');
  if (!existsSync(built)) return true;
  return ['web', 'shared', 'package-lock.json'].some((path) => newest(join(root, path)) > statSync(built).mtimeMs);
}

/** Starts something that outlives this process, with no console window on Windows. */
export function background(command, args, options = {}) {
  const child = spawn(command, args, { stdio: 'ignore', ...options, detached: true, windowsHide: true });
  child.unref();
  return child;
}

export function appBrowsers({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  if (platform === 'win32')
    return [
      join(env['ProgramFiles(x86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
      join(env.ProgramFiles ?? '', 'Microsoft/Edge/Application/msedge.exe'),
      join(env.ProgramFiles ?? '', 'Google/Chrome/Application/chrome.exe'),
      join(env['ProgramFiles(x86)'] ?? '', 'Google/Chrome/Application/chrome.exe'),
      join(env.LOCALAPPDATA ?? '', 'Google/Chrome/Application/chrome.exe'),
    ];
  if (platform === 'darwin')
    return [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ];
  return [];
}
