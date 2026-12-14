import { expect } from 'expect';
import * as subject from '../src/record.js';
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
import { silence } from '../src/grace.js';
import { picture } from '../src/snapshot.js';
const { record, watch } = subject;
const views = (world) => world.match.seats.map(picture);
function capture() {
  let log;
  const run = duel({
    start(room) {
      log = record(room, 4);
    },
    tick(room, tick, keys) {
      log.write(tick, keys);
    },
  });
  const room = run.find('a');
  run.handle('a', input(1));
  run.handle('b', input(1));
  run.clock(60);
  run.handle('a', input(2, { key: 'ArrowRight' }));
  run.clock(20);
  silence(room, 'a');
  log.lost(0);
  run.clock(200);
  run.handle('a', input(3));
  run.clock(130);
  return { log, tape: log.read(), world: room.world, run };
}

test(
  'The tape contains only inputs and release marks, with the full clock',
  () => {
    const log = record({ rule: 'Zone', players: [{ id: 'private' }] }, 9);
    const keys = [undefined, ' '];
    log.write(1, [undefined, undefined]);
    log.lost(1);
    log.lost(1);
    log.lost(0);
    log.write(2, keys);
    keys[1] = 'x';
    log.write(3, []);
    log.write(4, ['z', undefined]);
    log.write(5, []);
    const tape = log.read();
    expect(tape).toEqual({
      seed: 9,
      rule: 'Zone',
      ticks: 5,
      actions: [
        { tick: 2, keys: [null, ' '], resets: [1, 0] },
        { tick: 4, keys: ['z', null], resets: [] },
      ],
    });
    tape.actions[0].keys[1] = 'v';
    expect(log.read().actions[0].keys[1]).toBe(' ');
  },
  {
    hint: 'Remember every tick. Copy the two small arrays before clearing releases. Keep only the rule from the room.',
  },
);

test(
  'A real two-seat recording survives JSON and a rewind',
  () => {
    const { tape, world } = capture();
    const seek = watch(JSON.parse(JSON.stringify(tape)));
    expect(seek(1).match.seats.map((s) => s.placed)).toEqual([1, 1]);
    expect(views(seek(99))).toEqual(views(world));
    expect(seek(-5).ticks).toBe(0);
    expect(seek(4.7).ticks).toBe(4);
    expect(seek(4).match.seats[0].game.moveDir).toBe(1);
    expect(seek(5).match.seats[0].game.moveDir).toBe(0);
    expect(views(seek(20))).toEqual(views(world));
  },
  {
    hint: 'Use the same tick interval as the game. A disconnect stops the held direction at the start of the next tick.',
  },
);

test(
  'Editing one action changes the branch without changing time or the tape',
  () => {
    const { tape } = capture(),
      saved = structuredClone(tape);
    expect(tape.actions.map((a) => a.tick)).toEqual([1, 4, 5, 15]);
    const original = watch(tape),
      edited = watch(tape, 3);
    expect(views(edited(14))).toEqual(views(original(14)));
    expect(views(edited(15))).not.toEqual(views(original(15)));
    expect(edited(18).ticks).toBe(18);
    expect(edited(18).match.seats[0].placed).toBe(1);
    expect(original(18).match.seats[0].placed).toBe(2);
    expect(watch(tape, 2)(6).match.seats[0].game.moveDir).toBe(0);
    expect(tape).toEqual(saved);
  },
  {
    hint: 'Skip keys at the selected action index. The cursor, resets and simulation still advance on that tick.',
  },
);

test(
  'A shorter alternate future stops at its own top-out',
  () => {
    const tape = {
      seed: 7,
      rule: 'Duel',
      ticks: 150,
      actions: Array.from({ length: 40 }, (_, i) => ({
        tick: i + 1,
        keys: [' ', null],
        resets: [],
      })),
    };
    const seek = watch(tape);
    const w = seek(150);
    expect(w.match.outcome).toEqual({ winner: 'B' });
    expect(w.ticks).toBeLessThan(40);
    expect(seek(0).match.outcome).toBeNull();
  },
  {
    hint: 'Do not keep calling advance once an outcome exists. A backward seek still creates a fresh world.',
  },
);
