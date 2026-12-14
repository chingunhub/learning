import { expect } from 'expect';
import * as subject from '../src/observe.js';
import { director } from '../src/director.js';
const join = (run, id, code = '') => run.handle(id, { kind: 'join', name: 'Seat_' + id, code });
const vote = (run, id) => run.handle(id, { kind: 'ready', value: true });
const input = (seq, change = {}) => ({ kind: 'input', key: ' ', round: 1, seq, ...change });
function duel(events = {}, rule = 'Crossfire') {
  const run = director(3, events);
  join(run, 'a');
  join(run, 'b');
  run.handle('a', { kind: 'rule', value: rule });
  vote(run, 'b');
  vote(run, 'a');
  return run;
}
const { gallery } = subject;
const watch = (g, id = 'w', number = 1) => g.handle(id, { kind: 'watch', number });
function directory() {
  const game = duel();
  join(game, 'c', 'CODE');
  join(game, 'd', 'CODE');
  vote(game, 'c');
  vote(game, 'd');
  join(game, 'e');
  join(game, 'f');
  join(game, 'q');
  return { game, g: gallery(game) };
}

test(
  'Only public live rooms reach the directory',
  () => {
    const { game, g } = directory();
    expect(g.list()).toEqual([{ number: 1, names: ['Seat_a', 'Seat_b'], rule: 'Crossfire' }]);
    g.list()[0].names.pop();
    expect(g.list()[0].names).toHaveLength(2);
    vote(game, 'e');
    vote(game, 'f');
    expect(g.list().map((r) => r.number)).toEqual([1, 3]);
  },
  { hint: 'Pick only the three advertised fields. Build names with map.' },
);

test(
  'Guessing a number, joining from a seat and watching while queued all fail',
  () => {
    const { game, g } = directory();
    expect(watch(g, 'a')).toBe(false);
    expect(watch(g, 'q')).toBe(false);
    expect(watch(g)).toBe(true);
    for (const n of ['1', 2, 3, 9]) expect(watch(g, 'w', n)).toBe(false);
    expect(g.find('w')).toBe(game.find('b'));
    expect(g.find('a')).toBeUndefined();
  },
  { hint: 'Check both sides of the request. A failed change should not erase a previous view.' },
);

test(
  'Key packets stop at the gallery for spectators only',
  () => {
    const { game, g } = directory();
    watch(g);
    expect(g.handle('w', input(1))).toBe(false);
    expect(g.handle('w', { kind: 'join', name: 'Watcher', code: '' })).toBe(false);
    expect(game.find('w')).toBeUndefined();
    expect(g.handle('a', input(1))).toBe(true);
    game.clock(20);
    expect(game.find('a').world.match.seats[0].placed).toBe(1);
    g.handle('w', { kind: 'leave' });
    expect(g.find('w')).toBeUndefined();
    expect(game.find('a').phase).toBe('live');
  },
  {
    hint: 'Let leave and watch through. An active watch blocks the remaining commands from that ID.',
  },
);

test(
  'The audience stays for the result and leaves with the room',
  () => {
    const { game, g } = directory();
    watch(g);
    const room = g.find('w');
    room.world.match.seats[0].game.over = true;
    game.clock(20);
    expect(g.list()).toEqual([]);
    expect(watch(g, 'late')).toBe(false);
    expect(g.find('w')).toBe(room);
    g.handle('b', { kind: 'leave' });
    expect(g.find('w')).toBeUndefined();
    join(g, 'w');
    expect(game.find('w')).toBeDefined();
  },
  {
    hint: 'Use room membership to clean up current viewers. The directory can have a stricter rule.',
  },
);
