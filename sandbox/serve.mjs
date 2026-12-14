// Run from the exported project with npm run serve. No connection to Blockfall.
import './build.mjs';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { installCourts } from './support/court-host.mjs';

const compiled = await build({
  entryPoints: ['court.js'],
  bundle: true,
  platform: 'neutral',
  format: 'esm',
  target: 'es2022',
  write: false,
});
const game = { source: compiled.outputFiles[0].text, file: resolve('league.json') };
const page = readFileSync('index.html');
const server = createServer((req, res) => {
  if (req.method !== 'GET' || !['/', '/index.html'].includes(req.url.split('?')[0])) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(page);
});
const rooms = installCourts(server, (key) => (key === 'standalone' ? game : undefined));
server.listen(Number(process.env.PORT ?? 4837), '127.0.0.1', () => {
  console.log('Play on http://127.0.0.1:' + server.address().port + '/');
});
function stop() {
  rooms.close();
  server.close();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
