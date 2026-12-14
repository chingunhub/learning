import { expect } from 'expect';
import * as subject from '../src/grace.js';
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
const { silence, forfeit } = subject;

test(
  'A lost keyup is released on the correct board',
  () => {
    const run = duel({}, 'Duel'),
      room = run.find('b');
    const [a, b] = room.world.match.seats;
    run.handle('b', input(1, { key: 'ArrowLeft' }));
    run.handle('a', input(1, { key: 'ArrowRight' }));
    run.clock(20);
    run.handle('b', input(2, { key: 'ArrowDown' }));
    run.clock(20);
    expect(b.game.softDrop).toBe(true);
    expect(a.game.moveDir).toBe(1);
    const before = b.game.piece.col;
    expect(silence(room, 'b')).toBe(true);
    expect(b.game.softDrop).toBe(false);
    expect(b.game.moveDir).toBe(0);
    expect(a.game.moveDir).toBe(1);
    run.clock(200);
    expect(b.game.piece.col).toBe(before);
    expect(room.world.ticks).toBe(12);
  },
  { hint: 'Release only the selected seat. The clock and the other player continue.' },
);

test(
  'Old queued and carried drops cannot leak onto the next piece',
  () => {
    const run = duel(),
      r = run.find('a'),
      s = r.world.match.seats[0];
    run.handle('a', input(1, { key: 'x' }));
    run.clock(20);
    run.handle('a', input(2));
    run.handle('a', input(3));
    run.handle('b', input(1));
    s.commandQueue.push(' ');
    expect(silence(r, 'a')).toBe(true);
    expect(r.boxes[0]).toEqual({ round: 1, ack: 1, last: 1, queued: [] });
    expect(s.commandQueue).toEqual([]);
    expect(r.boxes[1].queued).toHaveLength(1);
    run.clock(20);
    expect(s.placed).toBe(0);
    expect(run.handle('a', input(2))).toBe(true);
  },
  { hint: 'Empty both buffers. The next accepted sequence after a break is ack plus one.' },
);

test(
  'A joint expiry is a draw, an individual one leaves a winner',
  () => {
    for (const [ids, winner] of [
      [['else', 'b'], 'a'],
      [['a'], 'b'],
      [['b', 'a'], null],
    ]) {
      const r = duel().find('a');
      expect(forfeit(r, ids)).toBe(true);
      expect(r.phase).toBe('result');
      expect(r.world.match.outcome).toEqual({ winner });
      expect(forfeit(r, ['a', 'b'])).toBe(false);
      expect(r.world.match.outcome).toEqual({ winner });
    }
  },
  { hint: 'Decide from both survivors at once and honour a finished phase.' },
);

test(
  'An early or late signal cannot invent an outcome',
  () => {
    const run = director(5);
    join(run, 'a');
    join(run, 'b');
    const r = run.find('a');
    expect(silence(r, 'a')).toBe(false);
    expect(forfeit(r, ['a'])).toBe(false);
    vote(run, 'a');
    vote(run, 'b');
    expect(silence(r, 'else')).toBe(false);
    expect(forfeit(r, ['other'])).toBe(false);
    r.world.match.outcome = { winner: 'a' };
    expect(forfeit(r, ['a'])).toBe(false);
    expect(r.world.match.outcome.winner).toBe('a');
  },
  {
    hint: 'Guard lobby and result before reading the world, then guard an outcome already written by the step.',
  },
);
