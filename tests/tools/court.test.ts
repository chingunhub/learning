import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installCourts } from '../../sandbox/court-host.mjs';
import { buildBrowserBundle, findCourt } from '../../server/services.js';

const Socket = createRequire(import.meta.url)('ws') as new (
  url: string,
  options: { origin: string },
) => WebSocket;
function wait<T extends keyof WebSocketEventMap>(ws: WebSocket, kind: T): Promise<WebSocketEventMap[T]> {
  return new Promise((resolve, reject) => {
    const alarm = setTimeout(() => reject(Error('Timed out waiting for ' + kind)), 6000);
    ws.addEventListener(
      kind,
      (e) => {
        clearTimeout(alarm);
        resolve(e);
      },
      { once: true },
    );
  });
}

test('a preview starts its own server, keeps broadcasts local and saves only to its own league', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'blockfall-courts-'));
  const http = createServer();
  const room = (marker: string) =>
    buildBrowserBundle(
      'm90/d1-local',
      {
        'preview.js': 'console.log("client")',
        'court.js': `import { badge } from "./shared.js";
      export function serve(host){
        const online=new Set();
        host.on("connection",player=>{
          online.add(player);
          player.on("close",()=>online.delete(player));
          player.on("message",text=>{
            const moves=(host.read()?.moves??0)+1;
            host.save({moves});
            for(const peer of online)peer.send(badge+"/"+text+"/"+online.size+"/"+moves);
          });
        });
      }`,
        'shared.js': 'export const badge=' + JSON.stringify(marker) + ';',
      },
      'preview.js',
    );
  const [a, b] = await Promise.all([room('A'), room('B')]);
  assert.ok(a.ok && b.ok);
  const courts = installCourts(http, (key) => {
    const source = findCourt(key)?.source;
    return source ? { source, file: join(temp, key + '.json') } : undefined;
  });
  http.listen(0, '127.0.0.1');
  await once(http, 'listening');
  const address = http.address();
  assert.ok(address && typeof address !== 'string');
  const host = '127.0.0.1:' + address.port;
  const sockets: WebSocket[] = [];
  function dial(version: string, origin = 'http://' + host) {
    const socket = new Socket('ws://' + host + '/wire/' + version, { origin });
    socket.addEventListener('error', () => {});
    sockets.push(socket);
    return socket;
  }
  try {
    const foreign = dial(a.version, 'http://localhost:1');
    await wait(foreign, 'error');
    assert.equal(courts.size(), 0);
    const [left, right, other] = await Promise.all(
      [a.version, a.version, b.version].map(async (v) => {
        const socket = dial(v);
        await wait(socket, 'open');
        return socket;
      }),
    );
    assert.equal(courts.size(), 2);
    const observations = [left, right, other].map((s) => wait(s, 'message'));
    left.send('left');
    other.send('solo');
    const data = (await Promise.all(observations)).map((m) => String(m.data));
    assert.deepEqual(data, ['A/left/2/1', 'A/left/2/1', 'B/solo/1/1']);
    const reply = wait(left, 'message');
    right.send('right');
    assert.equal((await reply).data, 'A/right/2/2');
    const record = JSON.parse(await readFile(join(temp, a.version + '.json'), 'utf8'));
    assert.deepEqual(record, { book: { moves: 2 }, revision: 2 });
  } finally {
    for (const s of sockets) s.close();
    courts.close();
    await new Promise((resolve) => http.close(resolve));
    await rm(temp, { recursive: true, force: true });
  }
});

test('an incomplete server reports a learner source location before opening a socket', async () => {
  const result = await buildBrowserBundle(
    'm90/d2-syntax',
    {
      'preview.js': 'console.log(1);',
      'court.js': 'import "./broken.js";',
      'broken.js': 'export function tick( {',
    },
    'preview.js',
  );
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.compileErrors[0]?.file, 'broken.js');
});
