// A single pairing experiment. Only the server sees a join code or socket ID.
// One pair at a time. The next chapter lets several games run together.
export function operate(host, step, { protocol, queue, lobby }) {
  let line = [];
  let pair = null;
  let room = null;
  const peers = new Map();
  function send() {
    for (const [id, s] of peers) {
      const position = line.findIndex((p) => p.id === id);
      const chairs = room?.players ?? pair ?? [];
      const message = {
        kind: 'seats',
        place: position < 0 ? 0 : position + 1,
        waiting: line.length,
        seat: chairs.findIndex((p) => p.id === id),
        players: chairs.map((p) => ({ name: p.name, ready: p.ready })),
        phase: room?.phase ?? (pair ? 'paired' : 'line'),
        rule: room?.rule,
      };
      s.send(JSON.stringify(message));
    }
  }
  function remove(id) {
    line = queue.withdraw(line, id);
    if (pair?.some((p) => p.id === id)) {
      pair = null;
      room = null;
    }
  }
  host.on('connection', (s) => {
    const id = s.id;
    peers.set(id, s);
    send();
    s.on('close', () => {
      peers.delete(id);
      remove(id);
      send();
    });
    s.on('message', (text) => {
      const command = protocol.decode(text);
      if (command?.kind === 'leave') remove(id);
      if (command?.kind === 'join' && !pair) {
        const result = queue.enter(line, { id, name: command.name, code: command.code });
        if (result) {
          line = result.line;
          pair = result.pair;
          if (pair && lobby) room = lobby.table(pair, 1);
        }
      }
      if (room) {
        if (command?.kind === 'ready') lobby.ready(room, id, command.value);
        let extra;
        try {
          extra = JSON.parse(text);
        } catch {
          return;
        }
        if (extra?.kind === 'rule') lobby.configure(room, id, extra.value);
      }
      send();
    });
  });
}
