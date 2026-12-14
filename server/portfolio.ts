import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { version } from 'esbuild';
import { zipSync, strToU8 } from 'fflate';
import { describeBuild, type Assembly } from './build-parts.js';
import { ROOT } from './paths.js';
import type { TaskItem } from './content.js';
import type { Files } from './runner.js';
import { buildBrowserBundle, getBundle, standalone } from './services.js';

// Only package the public preview and the workspace the learner can already
// open. Hidden tests, grading history and mentor data stay in Blockfall.
export async function prepareBuild(item: TaskItem, files: Files, inputs?: Set<string>) {
  const out = await buildBrowserBundle(item.key, files, item.preview!, inputs);
  if (!out.ok) {
    const problem = out.compileErrors?.[0];
    throw new Error(
      problem
        ? problem.file + ' · line ' + problem.line + ' · ' + problem.text
        : 'Check the preview in the editor.',
    );
  }
  return out;
}

export async function playBuild(item: TaskItem, files: Files, inputs?: Set<string>) {
  const out = await prepareBuild(item, files, inputs);
  const bundle = getBundle(item.key, out.version);
  if (!bundle) throw new Error('Build expired. Please reopen the player.');
  return { ...standalone(bundle), room: bundle.court ? out.url : undefined };
}

export async function downloadBuild(item: TaskItem, files: Files, assembly?: Assembly) {
  const { shell, html, room } = await playBuild(item, files, assembly?.inputs);
  const entry = item.preview!;
  const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
  const archive: Record<string, Uint8Array> = {};
  for (const [file, code] of Object.entries(files)) {
    if (!/^[\w.\/-]+$/.test(file) || file.split('/').some((part) => !part || part === '..' || part === '.'))
      throw new Error('Unexpected project path');
    archive[file] = strToU8(code);
  }
  const docs = [
    '# Blockfall • ' + item.title.replace(/^Drill: /, ''),
    '',
    room
      ? 'This build needs its own local WebSocket server. Use Node.js 24 or later. Run `npm install`, then `npm run serve`. Open the printed address in your browser. Use Open player 2 to join the same server in another window. Ctrl+C stops it.'
      : 'Open index.html in your browser to play this saved build. It also works offline.',
    '',
    '## Change the game',
    '',
    '1. Open this folder in your editor. Start in ' + item.focus.join(' and ') + '.',
    '2. With Node.js installed, run `npm install` once in this folder.',
    room
      ? '3. After editing, stop and restart `npm run serve` to rebuild both sides. Reload both windows.'
      : '3. After editing, run `npm run build` and refresh index.html.',
    '',
    'The preview starts in `' +
      entry +
      '`. Your course code and any earlier modules supplied by the course sit beside the small drawing helpers in support/.',
    'This is an independent copy. Changes here stay outside your graded workspace.',
    '',
    ...(room
      ? [
          'The server listens only on this computer. Run only code you trust. The league lessons use league.json for local game records. This export starts with no player data.',
          '',
        ]
      : []),
    ...describeBuild(assembly?.report() ?? []),
    'Includes Blockfall course material. See LICENSE.',
    '',
  ];
  const pkg = {
    name: 'my-blockfall-project',
    private: true,
    type: 'module',
    main: entry,
    scripts: { build: 'node build.mjs', ...(room ? { serve: 'node serve.mjs' } : {}) },
    devDependencies: {
      esbuild: version,
      ...(room ? { ws: JSON.parse(read('package.json')).dependencies.ws } : {}),
    },
  };
  Object.assign(archive, {
    'index.html': strToU8(html),
    'README.md': strToU8(docs.join('\n')),
    'package.json': strToU8(JSON.stringify(pkg, null, 2) + '\n'),
    'LICENSE': strToU8(read('LICENSE')),
    'build.mjs': strToU8(read('sandbox/rebuild.mjs')),
    'support/shell.html': strToU8(shell),
    'support/badge.js': strToU8(read('sandbox/badge.js')),
    'support/stage.js': strToU8(read('sandbox/stage.js')),
    'support/showcases.js': strToU8(read('sandbox/showcases.js')),
  });
  if (room) {
    archive['serve.mjs'] = strToU8(read('sandbox/serve.mjs'));
    for (const name of ['court-host.mjs', 'court-child.mjs'])
      archive['support/' + name] = strToU8(read('sandbox/' + name));
  }
  if (Object.values(files).some((code) => code.includes('@blockfall/art')))
    archive['support/avatars.js'] = strToU8(read('web/src/art/avatars.js'));
  return Buffer.from(zipSync(archive, { level: 5 }));
}
