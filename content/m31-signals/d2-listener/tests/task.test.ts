import { expect } from 'expect';
import * as subject from '../src/echo.js';
import { EventEmitter } from 'node:events';
function client(id = 'a') {
  const socket = new EventEmitter();
  socket.data = [];
  socket.id = id;
  socket.send = (text) => socket.data.push(JSON.parse(text));
  socket.line = (body) => socket.emit('message', JSON.stringify(body));
  return socket;
}
function room() {
  const peers = new Set(),
    a = client(),
    b = client('b'),
    c = client('c');
  for (const s of [a, b, c]) subject.listen(s, peers);
  return { peers, a, b, c };
}

test(
  'Joining and leaving update one shared Set',
  () => {
    const { peers, a, b, c } = room();
    expect(peers.size).toBe(3);
    b.emit('close');
    b.emit('close');
    expect([...peers]).toEqual([a, c]);
  },
  { hint: 'Register the close listener on this socket. Remove that same object.' },
);

test(
  'Ping goes home without an extra field',
  () => {
    const { a, b, c } = room();
    b.line({ kind: 'ping', id: 0, name: 'pretend' });
    expect(a.data).toEqual([]);
    expect(b.data).toEqual([{ kind: 'pong', id: 0 }]);
    expect(c.data).toEqual([]);
  },
  { hint: 'Zero is a valid id. Send a new object to just the current socket.' },
);

test(
  'Tap reaches each other player still here',
  () => {
    const { a, b, c } = room();
    a.line({ kind: 'tap', cell: 9, attack: 40 });
    c.emit('close');
    a.line({ kind: 'tap', cell: 0 });
    expect(a.data).toEqual([]);
    expect(b.data).toEqual([
      { kind: 'tap', cell: 9 },
      { kind: 'tap', cell: 0 },
    ]);
    expect(c.data).toEqual([{ kind: 'tap', cell: 9 }]);
  },
  { hint: 'Use the current members of the Set on every message.' },
);

test(
  'Bad messages leave the listener alive',
  () => {
    const { a, b } = room();
    a.emit('message', 'oops');
    for (const v of [
      null,
      {},
      [],
      { kind: 'nope' },
      ...[-1, 1.5, 1e20, '1'].map((id) => ({ kind: 'ping', id })),
      ...[-1, 10, 4.8, '2'].map((cell) => ({ kind: 'tap', cell })),
    ])
      a.line(v);
    a.line({ kind: 'ping', id: 27 });
    expect(a.data).toEqual([{ kind: 'pong', id: 27 }]);
    expect(b.data).toEqual([]);
  },
  {
    hint: 'Handle a parse error and null. Check numbers with Number.isSafeInteger or Number.isInteger.',
  },
);
