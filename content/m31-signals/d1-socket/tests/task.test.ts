import { expect } from 'expect';
import * as subject from '../src/link.js';
let socket;
class Fake {
  constructor(url) {
    socket = this;
    this.url = url;
    this.log = [];
    this.listeners = {};
    this.readyState = 0;
    this.bufferedAmount = 0;
    this.closed = 0;
  }
  addEventListener(name, f) {
    (this.listeners[name] ??= []).push(f);
  }
  emit(name, event = {}) {
    for (const f of this.listeners[name] ?? []) f(event);
    this['on' + name]?.(event);
  }
  send(t) {
    this.log.push(t);
  }
  close() {
    this.closed++;
  }
}
const dial = (events = {}) => subject.link('ws://example.test/wire/lab', events, Fake);
const open = () => {
  socket.readyState = 1;
  socket.emit('open');
};

test(
  'Construction is immediate, the open event is later',
  () => {
    const seen = [];
    const wire = dial({ open: () => seen.push('open') });
    expect(socket.url).toBe('ws://example.test/wire/lab');
    expect(wire.send('too early')).toBe(false);
    expect(seen).toEqual([]);
    open();
    expect(seen).toEqual(['open']);
    expect(wire.send('hello')).toBe(true);
    expect(socket.log).toEqual(['hello']);
  },
  { hint: 'Return both methods at once. Report open only inside the event handler.' },
);

test(
  'Incoming data, error and close reach different callbacks',
  () => {
    const log = [];
    dial({
      text: (s) => log.push(s),
      error: () => log.push('failed'),
      close: (code, reason) => log.push([code, reason]),
    });
    open();
    socket.emit('message', { data: '  hi  ' });
    socket.emit('error');
    socket.emit('close', { code: 1011, reason: 'stopped' });
    expect(log).toEqual(['  hi  ', 'failed', [1011, 'stopped']]);
  },
  { hint: 'Read data on a message and code and reason on a close event. Keep the spaces.' },
);

test(
  'Busy and non-text sends are refused',
  () => {
    const wire = dial();
    open();
    expect(wire.send({})).toBe(false);
    socket.bufferedAmount = 65537;
    expect(wire.send('load')).toBe(false);
    socket.bufferedAmount = 65536;
    expect(wire.send('')).toBe(true);
    for (const n of [2, 3]) {
      socket.readyState = n;
      expect(wire.send('late')).toBe(false);
    }
    expect(socket.log).toEqual(['']);
  },
  { hint: 'Empty text is valid. The limit is inclusive.' },
);

test(
  'Repeated local closes make one request',
  () => {
    const wire = dial();
    open();
    wire.close();
    wire.close();
    expect(socket.closed).toBe(1);
    expect(wire.send('x')).toBe(false);
    for (const name of ['message', 'error', 'close']) socket.emit(name);
    wire.close();
    expect(socket.closed).toBe(1);
  },
  { hint: "Use a local flag even if the test socket hasn't changed its readyState." },
);

test(
  'A peer can close first',
  () => {
    const wire = dial();
    open();
    socket.emit('close', { code: 1000, reason: 'done' });
    expect(wire.send('late')).toBe(false);
    wire.close();
    expect(socket.closed).toBe(0);
  },
  { hint: 'Update the same flag inside the close listener.' },
);
