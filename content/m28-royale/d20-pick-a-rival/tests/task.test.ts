import { expect } from 'expect';
import * as subject from '../src/target.js';
const cast = () =>
  ['a', 'b', 'c', 'd', 'e'].map((id, i) => ({
    id,
    placed: 0,
    game: { over: i === 2 },
    stats: { sent: [0, 8, 30, 5, 5][i] },
    pending: [],
  }));

test(
  'Skip eliminated opponents and wrap around the table',
  () => {
    const seats = cast();
    expect(seats.map((_, i) => subject.aim(seats, i))).toEqual([1, 3, -1, 4, 0]);
    expect(subject.aim(seats, 9)).toBe(-1);
    expect(subject.aim(seats.slice(0, 1), 0)).toBe(-1);
  },
  { hint: 'Walk one circle from the seat after the sender. No target is -1.' },
);

test(
  'Advance by surviving opponents every three pieces',
  () => {
    const seats = cast(),
      me = seats[1];
    const trace = [0, 2, 3, 6, 9, 30].map((n) => {
      me.placed = n;
      return subject.aim(seats, 1);
    });
    expect(trace).toEqual([3, 3, 4, 0, 3, 4]);
  },
  { hint: 'Rotate the list of remaining players, using its own length.' },
);

test(
  'A live pin wins, even when its index is zero',
  () => {
    const seats = cast(),
      me = seats[4];
    me.mode = 'leader';
    me.pin = 'a';
    expect(subject.aim(seats, 4)).toBe(0);
    me.pin = 'c';
    expect(subject.aim(seats, 4)).toBe(1);
    me.pin = 'e';
    expect(subject.aim(seats, 4)).toBe(1);
  },
  { hint: 'Find the pin among eligible indices before scoring them.' },
);

test(
  'Tie scores respect the rotated order',
  () => {
    const seats = cast(),
      me = seats[1];
    me.mode = 'leader';
    expect(subject.aim(seats, 1)).toBe(3);
    me.placed = 3;
    expect(subject.aim(seats, 1)).toBe(4);
    me.mode = 'other';
    me.placed = 6;
    expect(subject.aim(seats, 1)).toBe(0);
  },
  { hint: 'Use strict comparison. Equal values preserve the first eligible candidate.' },
);

test(
  'Choose by packet totals without editing them',
  () => {
    const seats = cast(),
      me = seats[0];
    me.pending = [
      { from: 'd', lines: 3 },
      { from: 'e', lines: 5 },
      { from: 'd', lines: 4 },
      { from: 'c', lines: 99 },
    ];
    seats[1].pending = [{ lines: 9 }];
    seats[3].pending = [{ lines: 2 }, { lines: 5 }];
    seats[4].pending = [{ lines: 6 }];
    me.mode = 'return';
    const before = structuredClone(seats);
    expect(subject.aim(seats, 0)).toBe(3);
    expect(seats).toEqual(before);
    me.mode = 'spread';
    expect(subject.aim(seats, 0)).toBe(4);
  },
  { hint: 'For Return filter your own queue. For Spread count rows in theirs.' },
);
