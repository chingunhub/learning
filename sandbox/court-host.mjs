// Used by both Blockfall and a downloaded game. A local teaching server for
// code you trust. Process limits contain mistakes. Never expose it on the LAN.
import { fork } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';

const childFile = fileURLToPath(new URL('./court-child.mjs', import.meta.url));
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => /^(pathext|systemroot|windir|lang|lc_all|tz)$/i.test(k)),
);

function readBook(file) {
  if (!file || !existsSync(file)) return { revision: 0, book: null };
  const record = JSON.parse(readFileSync(file, 'utf8'));
  if (!Number.isSafeInteger(record.revision) || record.revision < 0 || !Object.hasOwn(record, 'book'))
    throw new Error('Unreadable league record');
  return record;
}

function saveBook(file, packet) {
  if (!file || typeof packet.text !== 'string' || packet.text.length > 262144) return false;
  if (packet.revision !== readBook(file).revision) return false;
  const record = { revision: packet.revision + 1, book: JSON.parse(packet.text) };
  mkdirSync(dirname(file), { recursive: true });
  const next = file + '.next';
  writeFileSync(next, JSON.stringify(record), { mode: 0o600 });
  renameSync(next, file);
  return true;
}

const short = (text) => Array.from(text).slice(0, 28).join('');
export function installCourts(server, lookup) {
  const ws = new WebSocketServer({
    noServer: true,
    maxPayload: 8192,
    perMessageDeflate: false,
    clientTracking: false,
  });
  const active = new Map();
  function launch(key, bundle) {
    const initial = readBook(bundle.file);
    const child = fork(childFile, [], {
      cwd: dirname(childFile),
      env,
      windowsHide: true,
      execArgv: ['--permission', '--allow-fs-read=' + childFile, '--max-old-space-size=96', '--no-warnings'],
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    });
    const peers = new Map();
    let idle,
      closed = false,
      ready = false,
      lines = 0;
    let beat = Date.now();
    const limit = beat + 6000;
    function post(p) {
      if (!closed && child.connected) child.send(p, () => {});
    }
    function end(text, code = 1011) {
      if (closed) return;
      closed = true;
      active.delete(key);
      clearTimeout(idle);
      clearInterval(clock);
      for (const socket of peers.values()) {
        if (socket.readyState === WebSocket.OPEN) {
          if (code === 1011) socket.send(Buffer.from('Server stopped. ' + text));
          socket.close(code, short(text));
        }
      }
      peers.clear();
      child.kill('SIGKILL');
    }
    const clock = setInterval(() => {
      const now = Date.now();
      if (now - beat > 4500 || (!ready && now > limit))
        end('Server stopped responding. Check your loop and restart the preview.');
    }, 1000).unref();
    child.on('error', (e) => end(e.message));
    child.on('exit', () => end('The game server exited. Restart the preview.'));
    child.on('message', (p) => {
      if (closed || !p || typeof p !== 'object') return;
      if (p.type === 'ready') ready = true;
      if (p.type === 'beat') beat = Date.now();
      if (p.type === 'error') return end(String(p.text).slice(0, 360));
      if (p.type === 'record') {
        try {
          if (!saveBook(bundle.file, p)) post({ type: 'conflict' });
        } catch {
          end('Could not save the league. Check the local file.');
        }
        return;
      }
      const target = peers.get(p.id);
      if (target?.readyState !== WebSocket.OPEN) return;
      if (p.type === 'close') target.close(1000, 'Server closed');
      if (p.type !== 'send' || typeof p.text !== 'string' || p.text.length > 131072) return;
      if (target.bufferedAmount > 1048576) target.close(1013, 'Slow connection');
      else target.send(p.text);
    });
    // Diagnostic frames are binary. A browser helper routes them to the
    // learner's preview console before normal text-message handlers run.
    function log(chunk) {
      if (closed || lines++ >= 100) return;
      const message = Buffer.from(String(chunk).trim().slice(0, 600));
      for (const s of peers.values()) if (s.readyState === WebSocket.OPEN) s.send(message);
    }
    child.stdout.on('data', log);
    child.stderr.on('data', log);
    post({ type: 'start', source: bundle.source, ...initial });
    const room = {
      done: () => end('Preview closed', 1001),
      get empty() {
        return peers.size === 0;
      },
      accept(socket) {
        if (closed || peers.size >= 12) {
          socket.close(1013, 'Room full');
          return;
        }
        clearTimeout(idle);
        const id = randomUUID();
        peers.set(id, socket);
        let count = 0,
          since = Date.now();
        socket.on('error', () => socket.terminate());
        socket.on('message', (data, binary) => {
          if (binary) {
            socket.close(1003, 'Text only');
            return;
          }
          const now = Date.now();
          if (now - since >= 1000) {
            count = 0;
            since = now;
          }
          if (++count > 120) {
            socket.close(1008, 'Too many inputs');
            return;
          }
          post({ type: 'text', id, text: data.toString() });
        });
        socket.on('close', () => {
          peers.delete(id);
          post({ type: 'leave', id });
          if (!closed && !peers.size) idle = setTimeout(room.done, 25000).unref();
        });
        post({ type: 'join', id });
      },
    };
    active.set(key, room);
    return room;
  }
  function upgrade(req, socket, head) {
    const path = req.url ?? '';
    if (!path.startsWith('/wire/')) return;
    const match = /^\/wire\/(standalone|[0-9a-f-]{36})$/.exec(path);
    const address = server.address();
    const authority = req.headers.host;
    const hosts = ['127.0.0.1:' + address?.port, 'localhost:' + address?.port];
    if (!match || !hosts.includes(authority) || req.headers.origin !== 'http://' + authority) {
      socket.destroy();
      return;
    }
    const key = match[1];
    const bundle = lookup(key);
    if (!active.has(key) && !bundle) {
      socket.destroy();
      return;
    }
    ws.handleUpgrade(req, socket, head, (client) => {
      try {
        if (!active.has(key) && active.size >= 6) {
          const free = [...active.values()].find((room) => room.empty);
          if (!free) {
            client.close(1013, 'Close a previous lab');
            return;
          }
          free.done();
        }
        (active.get(key) ?? launch(key, bundle)).accept(client);
      } catch {
        client.close(1011, 'Could not open the lab');
      }
    });
  }
  function close() {
    server.off('upgrade', upgrade);
    for (const room of active.values()) room.done();
    ws.close();
  }
  server.on('upgrade', upgrade);
  server.once('close', close);
  return { close, size: () => active.size };
}
