import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../../server/paths.js';

/** No learner progress or credentials. Never attach a test to a running app. */
export async function withTestServer(run: (url: string, data: string) => Promise<void>, reuseData?: string, desktop = false) {
  const data = reuseData ?? (await mkdtemp(join(tmpdir(), 'blockfall-test-')));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !/^(?:OPENAI|ANTHROPIC|BLOCKFALL)_/i.test(k)),
  );
  const server = spawn(process.execPath, ['--import', 'tsx', 'server/main.ts'], {
    cwd: ROOT,
    windowsHide: true,
    env: { ...env, BLOCKFALL_DATA: data, BLOCKFALL_PORT: '0', BLOCKFALL_STOP_ON_CLOSE: desktop ? '1' : '0' },
  });
  const exit = once(server, 'close');
  server.stderr.pipe(process.stderr);
  let root: string | undefined;
  try {
    root = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('The test server did not start.')), 25000);
      let message = '';
      server.stdout.on('data', (chunk) => {
        message = (message + chunk).slice(-1024);
        const found = message.match(/localhost:(\d+)/);
        if (!found) return;
        clearTimeout(timer);
        resolve('http://127.0.0.1:' + found[1]);
      });
      server.once('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      server.once('close', (code) => {
        clearTimeout(timer);
        reject(Error('Server stopped with code ' + code));
      });
    });
    await run(root, data);
    if (desktop) {
      const [code] = await Promise.race([
        exit,
        new Promise<never>((_, reject) => setTimeout(() => reject(Error('Blockfall did not close with its last window')), 20000).unref()),
      ]);
      if (code !== 0) throw Error('Blockfall did not exit cleanly.');
      console.log('OK   desktop auto-close after the final window');
    }
  } finally {
    if (root && server.exitCode === null) {
      await fetch(root + '/api/shutdown', { method: 'POST', signal: AbortSignal.timeout(3000) }).catch(
        () => {},
      );
    }
    const timer = setTimeout(() => server.kill(), 2500);
    try {
      await exit;
    } finally {
      clearTimeout(timer);
      if (!reuseData) await rm(data, { recursive: true, force: true, maxRetries: 4, retryDelay: 80 });
    }
  }
}
