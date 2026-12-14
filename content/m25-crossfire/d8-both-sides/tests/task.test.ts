import { expect } from 'expect';
import * as subject from '../src/frame.js';
import { seededGame } from '../cpu/turn.js';
import { createPiece } from '../engine/pieces.js';
import { createGrid } from '../engine/grid.js';
import { boardFrom } from '../cpu/scenarios.js';
import { GARBAGE } from '../rivals/counter.js';
const shot = (rows = 0, extra = {}) => ({
  rows,
  spin: 'none',
  type: 'I',
  chain: 0,
  combo: rows ? 1 : 0,
  perfect: false,
  broke: 0,
  lost: 0,
  points: 0,
  cells: [],
  ...extra,
});

import { player, receive } from '../src/settle.js';
import { waiting } from '../src/packets.js';
const group = () => ['M', 'P', 'S'].map((id) => player(id, 2));

test(
  "New attacks cross without stealing each other's cancellation",
  () => {
    const seats = group().slice(0, 2);
    const turns = Object.freeze([
      { from: 1, to: 0, note: shot(3, { spin: 'full' }) },
      { from: 0, to: 1, note: shot(4) },
    ]);
    expect(subject.frame(seats, turns, 120)).toEqual([
      { from: 0, to: 1, outgoing: 4, cancelled: 0, rise: 0, sent: 4 },
      { from: 1, to: 0, outgoing: 6, cancelled: 0, rise: 0, sent: 6 },
    ]);
    expect(seats.map((s) => waiting(s.pending))).toEqual([6, 4]);
    expect(seats.map((s) => s.stats.sent)).toEqual([4, 6]);
    expect(seats[0].pending[0]).toMatchObject({ from: 'P', at: 870 });
  },
  { hint: "Don't deliver the first packet until the second seat has finished deciding." },
);

test(
  'Every decision sees its old queue and packets arrive in stable sender order',
  () => {
    const seats = group();
    receive(seats[2], 'earlier', 2, 0);
    const visible = [];
    const turns = [1, 2, 0].map((i) => Object.freeze({ from: i, to: 2, note: shot(1) }));
    const results = subject.frame(seats, turns, 900, (seat, note, ms) => {
      visible.push([seat.id, waiting(seats[2].pending), ms]);
      return { outgoing: 3, rise: 0, cancelled: 0 };
    });
    expect(visible).toEqual([
      ['M', 2, 900],
      ['P', 2, 900],
      ['S', 2, 900],
    ]);
    expect(seats[2].pending.map((p) => p.from)).toEqual(['earlier', 'M', 'P']);
    expect(results.map((r) => r.sent)).toEqual([3, 3, 0]);
    expect(turns.map((t) => t.from)).toEqual([1, 2, 0]);
  },
  { hint: 'Sort a copy and use the supplied resolve function. Never target your own seat.' },
);

test(
  'No phantom damage to missing or eliminated players',
  () => {
    const s = group();
    s[2].game.over = true;
    const result = subject.frame(
      s,
      [
        { from: 0, to: -1, note: shot(4) },
        { from: 1, to: 2, note: shot(4) },
      ],
      0,
    );
    expect(result.map((r) => r.outgoing)).toEqual([4, 4]);
    expect(result.map((r) => r.sent)).toEqual([0, 0]);
    expect(s.map((p) => p.stats.sent)).toEqual([0, 0, 0]);
    expect(s[2].pending).toEqual([]);
  },
  { hint: "Record the generated attack even if there's nobody to receive it." },
);

test(
  'A draw is a result, not a game still in progress',
  () => {
    const seats = group();
    seats[0].game.over = true;
    expect(subject.verdict(seats)).toBeNull();
    seats[1].game.over = true;
    expect(subject.verdict(seats)).toEqual({ winner: 'S' });
    seats[2].game.over = true;
    expect(subject.verdict(seats)).toEqual({ winner: null });
  },
  { hint: 'Count the survivors once after all placements.' },
);
