// One process per active multiplayer preview. Only strings and tiny lifecycle
// events cross this boundary. Blockfall owns the sockets, the learner owns the rules.
import { EventEmitter } from 'node:events';

const peers = new Map();
const host = new EventEmitter();
const send = (packet) => {
  if (process.connected) process.send(packet, () => {});
};
function fail(error) {
  const text = String(error?.message ?? error).slice(0, 350);
  send({ type: 'error', text });
  setTimeout(() => process.exit(1), 80).unref();
}
process.on('uncaughtException', fail);
process.on('unhandledRejection', fail);
process.on('disconnect', () => process.exit());
setInterval(() => send({ type: 'beat' }), 600).unref();

function deliver(packet) {
  const { type, id, text } = packet;
  if (type === 'join') {
    const peer = new EventEmitter();
    peer.id = id;
    peer.send = (line) => {
      if (typeof line !== 'string') throw new TypeError('socket.send expects text. Try JSON.stringify.');
      if (line.length > 128 * 1024) throw new RangeError('Server message too large. Send a smaller view.');
      if (peers.has(id)) send({ type: 'send', id, text: line });
    };
    peer.close = () => send({ type: 'close', id });
    peers.set(id, peer);
    host.emit('connection', peer);
  } else if (type === 'leave') {
    const peer = peers.get(id);
    peers.delete(id);
    peer?.emit('close');
  } else if (type === 'text') {
    peers.get(id)?.emit('message', text);
  } else if (type === 'conflict') {
    fail('Another window changed the league. Reconnect to load its latest results.');
  }
}

let ready = false;
const pending = [];
process.on('message', async (packet) => {
  if (packet.type !== 'start') {
    if (!ready) pending.push(packet);
    else deliver(packet);
    return;
  }
  if (!packet.source || ready) return;
  const { serve } = await import(
    'data:text/javascript;base64,' + Buffer.from(packet.source).toString('base64')
  );
  if (typeof serve !== 'function') throw new TypeError('Export serve(host) from court.js.');
  let revision = packet.revision,
    book = packet.book;
  host.read = () => structuredClone(book);
  host.save = (value) => {
    const text = JSON.stringify(value);
    if (!text || text.length > 262144) throw new RangeError('Save a smaller, JSON-compatible league table.');
    book = JSON.parse(text);
    send({ type: 'record', text, revision: revision++ });
  };
  await serve(host);
  ready = true;
  for (const p of pending) deliver(p);
  pending.length = 0;
  send({ type: 'ready' });
});
