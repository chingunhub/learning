// Server wiring shared by the rest of the labs. A visitor sees only a public
// view. Round numbers and seat indices cross the network, socket IDs never do.
import { decode } from './src/protocol.js';
import { picture } from './src/snapshot.js';
import { director } from './src/director.js';

export function venue(host, install = []) {
  const sockets = new Set();
  const features = [];
  const notify = (name, ...args) => {
    for (const f of features) f[name]?.(...args);
  };
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const game = director(seed, {
    compatible: (a, b) => features.every((f) => f.compatible?.(a, b) !== false),
    pair: (room) => notify('pair', room),
    start: (room) => notify('start', room, seed + room.number),
    tick: (room, t, keys, hits) => notify('tick', room, t, keys, hits),
    finish: (room) => notify('finish', room),
  });
  function send(client, packet) {
    if (sockets.has(client)) client.socket.send(JSON.stringify(packet));
  }
  const api = {
    host,
    game,
    sockets,
    send,
    notify,
    dispatch: (id, command) => game?.handle(id, command),
    room: (id) => game?.find(id),
    disconnect: (client) => game?.handle(client.id, { kind: 'leave' }),
    now: () => performance.now(),
    publish,
  };
  for (const factory of install) features.push(factory(api));

  function card(client) {
    const room = api.room(client.id);
    const position = game?.waiting().findIndex((p) => p.id === client.id) ?? -1;
    const data = { kind: 'state', phase: position >= 0 ? 'queue' : 'idle', place: position + 1 };
    if (room) {
      const me = room.players.findIndex((p) => p.id === client.id);
      Object.assign(data, {
        phase: room.phase,
        round: room.number,
        seat: me,
        rule: room.rule,
        players: room.players.map((p) => ({ name: p.name, ready: p.ready })),
      });
      if (room.world) {
        const match = room.world.match;
        const winner = match.outcome?.winner;
        data.ms = match.ms;
        data.tick = room.world.ticks;
        data.boards = match.seats.map(picture);
        data.winner = room.players.findIndex((p) => p.id === winner);
        if (me >= 0) {
          data.ack = room.boxes[me].ack;
          data.last = room.boxes[me].last;
        }
      }
    }
    notify('view', client, room, data);
    return data;
  }

  function publish() {
    for (const client of sockets) {
      const line = JSON.stringify(card(client));
      if (client.previous !== line) {
        client.socket.send(line);
        client.previous = line;
      }
    }
  }

  function message(client, text) {
    let extra;
    try {
      extra = JSON.parse(text);
    } catch {
      return;
    }
    if (!extra || Array.isArray(extra) || typeof extra.kind !== 'string') return;
    if (features.some((f) => f.packet?.(client, extra) === true)) return;
    const request = extra.kind === 'rule' ? { kind: 'rule', value: extra.value } : decode(text);
    if (!request) return;
    if (features.some((f) => f.before?.(client, request) === false)) return;
    const result = api.dispatch(client.id, request);
    if (request.kind === 'input' && result === false) {
      send(client, { kind: 'refused', round: request.round, seq: request.seq });
    }
    if (request.kind !== 'input') publish();
  }

  host.on('connection', (socket) => {
    const client = { socket, id: socket.id, previous: '' };
    sockets.add(client);
    socket.on('message', (text) => message(client, text));
    socket.on('close', () => {
      sockets.delete(client);
      api.disconnect(client);
      notify('close', client);
      publish();
    });
    notify('open', client);
    publish();
  });

  let then = performance.now(),
    broadcast = then;
  setInterval(() => {
    const now = performance.now();
    const dt = now - then;
    then = now;
    notify('beforeTick', now);
    game?.clock(dt);
    if (now - broadcast >= 39) {
      broadcast = now;
      publish();
    }
  }, 10);
}
