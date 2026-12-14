import { expect } from 'expect';
import * as subject from '../src/royale.js';
import { prepare } from '../src/rehearse.js';
import { waiting } from '../src/packets.js';
import { cast } from '../rivals/choose.js';
const room = (humans = []) =>
  subject.arena(
    cast.map((face, i) => ({
      id: face,
      face,
      human: humans.includes(i),
      mode: i === 1 ? 'return' : undefined,
    })),
    4,
    false,
  );
const idle = () => undefined;

test(
  'One roster, seven seats, at most one driver',
  () => {
    const m = room([2, 6]);
    expect(m.driver).toBe(2);
    expect(m.seats.map((s) => s.human)).toEqual([false, false, true, false, false, false, false]);
    expect(m.seats[0]).toMatchObject({
      mode: 'cycle',
      pin: null,
      rank: null,
      ended: null,
      useZone: false,
    });
    expect(m.seats[1].mode).toBe('return');
    expect(room().driver).toBe(-1);
  },
  { hint: 'Initialise from roster, then use the first human index consistently.' },
);

test(
  'Takeover is atomic and invalidates both old plans',
  () => {
    const m = room([1]);
    m.seats[3].game.over = true;
    const original = m.seats[1];
    original.commandQueue.push(' ');
    for (const i of [1, 3, 99]) expect(subject.steer(m, i)).toBe(false);
    expect(original.human).toBe(true);
    expect(original.version).toBe(0);
    expect(subject.steer(m, 4)).toBe(true);
    expect(original.commandQueue).toEqual([]);
    expect(original.version).toBe(1);
    expect(m.seats[4].version).toBe(1);
    expect(subject.steer(m, -1)).toBe(true);
    expect(m.driver).toBe(-1);
    expect(m.seats.every((s) => !s.human)).toBe(true);
  },
  { hint: 'Check the destination first. Both drivers change through control.' },
);

test(
  'One key reaches the designated seat and its chosen rival',
  () => {
    const m = room([3]);
    const user = m.seats[3];
    prepare(user.game, 'Four');
    user.pin = m.seats[6].id;
    const hits = subject.tick(m, 20, ' ', idle);
    expect(hits.map((h) => [h.from, h.to, h.sent])).toEqual([[3, 6, 4]]);
    expect(waiting(m.seats[6].pending)).toBe(4);
    expect(m.seats.map((s) => s.placed)).toEqual([0, 0, 0, 1, 0, 0, 0]);
    expect(m.ms).toBe(20);
  },
  { hint: 'Call step once, with the indexed input and your aim function.' },
);

test(
  'Two eliminations tie and keep their original time',
  () => {
    const m = room([5]);
    const refs = m.seats.slice();
    const ask = (seat) => ([refs[1], refs[6]].includes(seat) ? null : undefined);
    subject.tick(m, 30, null, ask);
    expect(m.seats.map((s) => s.rank)).toEqual([null, 6, null, null, null, null, 6]);
    expect(m.outcome).toBeNull();
    subject.tick(m, 90, null, () => null);
    expect(m.outcome).toEqual({ winner: refs[5].id });
    expect(m.seats.map((s) => s.ended)).toEqual([120, 30, 120, 120, 120, 120, 30]);
    expect(m.seats.map((s) => s.rank)).toEqual([2, 6, 2, 2, 2, 1, 6]);
    expect(m.seats.every((s, i) => s === refs[i])).toBe(true);
    expect(subject.steer(m, -1)).toBe(false);
  },
  { hint: 'Stamp new finishes after counting all survivors and leave the old records in place.' },
);

test(
  'The former player can keep watching without steering',
  () => {
    const m = room([1]);
    m.seats[1].game.over = true;
    subject.tick(m, 40, ' ', idle);
    expect(m.driver).toBe(-1);
    expect(m.seats[1].human).toBe(false);
    expect(m.seats[1].rank).toBe(7);
    expect(m.outcome).toBeNull();
    expect(subject.steer(m, 5)).toBe(true);
  },
  { hint: "Clear the driver's index and controls even if the room survives." },
);

test(
  'Pausing and the final draw freeze the same clock',
  () => {
    const m = room();
    m.paused = true;
    expect(subject.tick(m, 100, ' ', () => null)).toEqual([]);
    expect(m.ms).toBe(0);
    m.paused = false;
    subject.tick(m, 17, undefined, () => null);
    expect(m.outcome).toEqual({ winner: null });
    expect(m.seats.every((s) => s.rank === 1 && s.ended === 17)).toBe(true);
    subject.tick(m, 101, undefined, idle);
    expect(m.ms).toBe(17);
  },
  { hint: 'No survivors means a shared first and a draw. Frozen matches ignore inputs.' },
);
