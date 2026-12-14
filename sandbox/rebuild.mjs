// In a downloaded project, run npm install once and npm run build after edits.
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const project = JSON.parse(await readFile('package.json', 'utf8'));
// The royale runs the search off the UI thread. Include its program inside
// index.html too, so opening the game from a folder works without a server.
const planner = {
  name: 'planner',
  setup(context) {
    context.onResolve({ filter: /^@blockfall\/planner$/ }, () => ({
      path: 'src/planner.js',
      namespace: 'planner',
    }));
    context.onLoad({ filter: /.*/, namespace: 'planner' }, async ({ path }) => {
      const worker = await build({
        entryPoints: [path],
        bundle: true,
        format: 'iife',
        platform: 'browser',
        write: false,
      });
      return { contents: worker.outputFiles[0].text, loader: 'text' };
    });
  },
};
const result = await build({
  plugins: [planner],
  entryPoints: [project.main],
  platform: 'browser',
  bundle: true,
  format: 'esm',
  write: false,
  outdir: 'out',
  alias: {
    '@blockfall/badge': './support/badge.js',
    '@blockfall/stage': './support/stage.js',
    '@blockfall/art': './support/avatars.js',
  },
  define: { __BLOCKFALL_PROFILE__: JSON.stringify('standalone') },
});
const asset = (extension) =>
  Buffer.from(result.outputFiles.find((f) => f.path.endsWith(extension))?.contents ?? '').toString('base64');
const page = await readFile('support/shell.html', 'utf8');
await writeFile(
  'index.html',
  page.replace('__BUNDLE_CSS__', asset('.css')).replace('__BUNDLE_JS__', asset('.js')),
);
console.log('Built index.html. Refresh it in your browser.');
