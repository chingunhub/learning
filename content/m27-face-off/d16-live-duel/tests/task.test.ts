import { expect } from 'expect';
import * as subject from '../src/duel.js';
import { roster } from '../src/roster.js';
import { prepare } from '../src/rehearse.js';
import { press } from '../src/zone.js';
import { waiting } from '../src/packets.js';
const game = (humans = [true, true], zone = true) =>
  roster(
    humans.map((human, i) => ({ id: 'p' + i, face: 'master', human, pps: i ? 1 : 3 })),
    4,
    zone,
  );
const drop = () => ({ style: 'master', moves: ['drop'] });

test(
  'One clock freezes after a pause or decision',
  () => {
    const match = game();
    match.paused = true;
    expect(subject.step(match, 100, [' '])).toEqual([]);
    expect(match.ms).toBe(0);
    match.paused = false;
    subject.step(match, 42);
    expect(match.ms).toBe(42);
    match.outcome = { winner: 'p0' };
    expect(subject.step(match, 90, [' '])).toEqual([]);
    expect(match.seats[0].placed).toBe(0);
    expect(match.ms).toBe(42);
  },
  { hint: 'Put the gate above both input and time.' },
);

test(
  'Two different clears cross on the same frame without charging a disabled Zone',
  () => {
    const match = game([true, true], false);
    const [a, b] = match.seats;
    prepare(a.game, 'Four');
    prepare(b.game, 'T triple');
    const hits = subject.step(match, 33, [' ', ' ']);
    expect(hits.map((h) => [h.from, h.to, h.note.rows, h.sent, h.at])).toEqual([
      [0, 1, 4, 4, 33],
      [1, 0, 3, 6, 33],
    ]);
    expect([waiting(a.pending), waiting(b.pending)]).toEqual([6, 4]);
    expect([a.placed, b.placed, a.zone.charge, b.zone.charge]).toEqual([1, 1, 0, 0]);
    expect(match.outcome).toBeNull();
  },
  { hint: 'Collect both turns before you resolve either one. Send plain matches through settle.' },
);

test(
  'Deadlines close before a landing on the very same tick',
  () => {
    const match = game();
    const [a, b] = match.seats;
    a.zone.charge = 6;
    press(a, 0);
    prepare(a.game, 'Four');
    match.ms = 4999;
    const hits = subject.step(match, 1, [' ']);
    expect(hits.map((h) => h.note?.rows ?? null)).toEqual([null, 4]);
    expect(a.lastBurst.lines).toBe(0);
    expect([a.placed, a.zone.charge, a.version]).toEqual([1, 4, 1]);
    expect(waiting(b.pending)).toBe(4);
  },
  { hint: 'Resolve every timeout with note:null before humanTurn sees the input.' },
);

test(
  'A manual release is a turn without a placement',
  () => {
    const match = game();
    const a = match.seats[1];
    a.zone.charge = 6;
    prepare(a.game, 'Four');
    subject.step(match, 5, [undefined, 'v']);
    expect(subject.step(match, 1, [undefined, ' '])[0].sent).toBe(0);
    const release = subject.step(match, 1, [undefined, 'v']);
    expect(release[0].note).toBeNull();
    expect(release[0].sent).toBeGreaterThanOrEqual(4);
    expect(a.placed).toBe(1);
  },
  { hint: 'Keep explicit nulls in the batch. Index the keys by seat.' },
);

test(
  'Only the bot whose deadline has arrived drops',
  () => {
    const match = game([false, false]);
    let asks = 0;
    const offer = () => {
      asks++;
      return drop();
    };
    subject.step(match, 10, [], offer);
    subject.step(match, 450, [], offer);
    expect(asks).toBe(2);
    expect(match.seats.map((s) => s.placed)).toEqual([1, 0]);
    subject.step(match, 700, [], offer);
    expect(match.seats[1].placed).toBe(1);
  },
  { hint: 'Arm once per plan. Use the time shared by the two seats.' },
);

test(
  'A missing reply never blocks another seat or ends the game',
  () => {
    const match = game([false, true, true]);
    const hits = subject.step(
      match,
      15,
      [undefined, ' '],
      () => undefined,
      (seats, i) => (i + 1) % seats.length,
    );
    expect(hits.map((h) => [h.from, h.to])).toEqual([[1, 2]]);
    expect(match.outcome).toBeNull();
    expect(match.seats[0].game.over).toBe(false);
    match.seats[2].game.over = true;
    subject.step(match, 20, [], () => null);
    expect(match.outcome).toEqual({ winner: 'p1' });
  },
  { hint: 'Use strict equality for the no-moves result. Allow a custom target selector.' },
);

test(
  'Two top-outs on the final tick make a draw',
  () => {
    const match = game([false, false]);
    subject.step(match, 22, [], () => null);
    expect(match.outcome).toEqual({ winner: null });
  },
  { hint: 'Call verdict after all living players have had their turn.' },
);
