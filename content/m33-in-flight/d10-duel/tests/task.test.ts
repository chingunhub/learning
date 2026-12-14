import { expect } from 'expect';
import * as subject from '../src/director.js';
const { director } = subject;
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

test(
  'An arrival can wait once and belong to only one pair',
  () => {
    const paired = [];
    const run = director(8, { pair: (r) => paired.push(r.number) });
    join(run, 'a', 'LAKE');
    join(run, 'a');
    join(run, 'b');
    expect(run.waiting().map((p) => p.id)).toEqual(['a', 'b']);
    join(run, 'c');
    join(run, 'd', 'LAKE');
    join(run, 'b');
    expect(paired).toEqual([1, 2]);
    expect(run.find('d')).toMatchObject({ code: 'LAKE', number: 2 });
    expect(run.find('a')).toBe(run.find('d'));
    expect(run.waiting()).toEqual([]);
    run.handle('a', { kind: 'leave' });
    expect(run.rooms.size).toBe(1);
    expect(run.find('d')).toBeUndefined();
    join(run, 'd');
    run.handle('d', { kind: 'leave' });
    expect(run.waiting()).toEqual([]);
  },
  { hint: 'Use enter only when not seated. Remove the room itself from the Set on leave.' },
);

test(
  'One start produces two independent inboxes and a deterministic bag',
  () => {
    let starts = 0;
    const run = duel({ start: (r) => starts++ });
    const room = run.find('a'),
      world = room.world;
    vote(run, 'b');
    expect(starts).toBe(1);
    expect(room.world).toBe(world);
    expect(room.boxes[0]).not.toBe(room.boxes[1]);
    expect(world.match.seats[0].game.piece.type).toBe('I');
    expect(world.match.seats[0].game.queue).toEqual(
      duel().find('a').world.match.seats[1].game.queue,
    );
  },
  { hint: "Use ready's return value, not the current phase alone, to initialise the world." },
);

test(
  'The sender owns their seat and ticks own the board',
  () => {
    const trace = [];
    const run = duel({
      tick: (r, t, keys, hits) => trace.push([t, keys, hits.map((h) => h.sent), r.boxes[0].ack]),
    });
    const room = run.find('a');
    expect(run.handle('a', input(1, { seat: 1 }))).toBe(true);
    expect(run.handle('a', input(1))).toBe(false);
    expect(run.handle('b', input(1, { round: 2 }))).toBe(false);
    run.handle('outsider', input(1));
    expect(room.world.match.seats[0].placed).toBe(0);
    run.clock(40);
    expect(trace).toEqual([
      [1, [' ', undefined], [4], 1],
      [2, [undefined, undefined], [], 1],
    ]);
    expect(room.world.match.seats[1].pending[0].lines).toBe(4);
  },
  {
    hint: 'Use the connection ID for routing. A command waits for advance. Confirm it before calling the observer.',
  },
);

test(
  'A second room progresses separately while a lobby waits',
  () => {
    const run = duel();
    join(run, 'c');
    join(run, 'd');
    vote(run, 'c');
    run.handle('c', input(1, { round: 2 }));
    run.clock(25);
    expect(run.find('c').world).toBeUndefined();
    vote(run, 'd');
    run.clock(35);
    expect(run.find('a').world.ticks).toBe(3);
    expect(run.find('d').world.ticks).toBe(1);
    expect(run.find('c').world.match.seats[0].placed).toBe(0);
  },
  { hint: 'Pass the same elapsed time independently to each live room, with its own carry.' },
);

test(
  'Finished games stay finished',
  () => {
    let ended = 0;
    const run = duel({
      finish: (r) => {
        ended++;
        expect(r.phase).toBe('result');
      },
    });
    const room = run.find('a');
    room.world.match.seats[1].game.over = true;
    run.clock(40);
    run.clock(80);
    expect(ended).toBe(1);
    expect(room.world.ticks).toBe(1);
    expect(room.phase).toBe('result');
    run.handle('a', input(1));
    expect(room.boxes[0].last).toBe(0);
  },
  { hint: 'Change phase before finish and stop accepting keys after the result.' },
);

test(
  'A custom matching constraint survives composition',
  () => {
    const run = director(1, { compatible: () => false });
    join(run, 'a');
    join(run, 'b');
    expect(run.rooms.size).toBe(0);
    expect(run.waiting()).toHaveLength(2);
  },
  { hint: 'Pass the optional predicate to enter so the later league can supply its own rule.' },
);
