import { expect } from 'expect';
import * as subject from '../src/report.js';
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

import { arena, tick } from '../src/royale.js';
import { prepare } from '../src/rehearse.js';
const match = () =>
  arena(
    [
      { id: 'me', face: 'master', human: true },
      { id: 'other', face: 'wide' },
    ],
    4,
  );
const receipt = (note, at = 1, sent = 0) => ({ note, at, sent });

test(
  'Independent empty ledgers and a safe zero-duration report',
  () => {
    const a = subject.ledger(),
      b = subject.ledger();
    a.clears[2] = 8;
    a.spins.T1 = 2;
    expect(b).toMatchObject({
      clears: [0, 0, 0, 0],
      spins: {},
      minis: 0,
      perfect: 0,
      combo: 0,
      b2b: 0,
      releases: 0,
      deepest: 0,
      spike: 0,
      last: null,
    });
    expect(b.spins).toEqual({});
    expect(subject.report(match().seats[0], b, 0)).toMatchObject({
      efficiency: 0,
      apm: 0,
      pps: 0,
      lpm: 0,
    });
  },
  { hint: 'Create the arrays and objects inside the factory. Guard empty time and piece counts.' },
);

test(
  'Overlapping categories count the landing exactly once each',
  () => {
    const book = subject.ledger();
    for (const note of [
      shot(2, { type: 'T', spin: 'full', perfect: true, chain: 8, combo: 2 }),
      shot(2, { type: 'T', spin: 'full', chain: 3, combo: 5 }),
      shot(1, { type: 'J', spin: 'full' }),
      shot(1, { type: 'L', spin: 'mini' }),
      shot(4),
      shot(3),
      shot(0, { type: 'S', spin: 'full' }),
      shot(0, { type: 'L', spin: 'mini' }),
    ])
      subject.log(book, receipt(note), null);
    expect(book.clears).toEqual([2, 2, 1, 1]);
    expect(book.spins).toEqual({ T2: 2, J1: 1 });
    expect(book).toMatchObject({ minis: 1, perfect: 1, combo: 5, b2b: 8 });
  },
  { hint: 'A perfect spin double counts in all three categories. Only positive rows are clears.' },
);

test(
  "Two receipts on the same tick don't duplicate a release",
  () => {
    const book = subject.ledger();
    const burst = { at: 6100, lines: 22 };
    subject.log(book, receipt(null, 6100, 41), burst);
    subject.log(book, receipt(shot(2), 6100, 2), burst);
    subject.log(book, receipt(shot(1), 7000), { ...burst });
    expect(book).toMatchObject({ spike: 41, releases: 1, deepest: 22 });
    subject.log(book, receipt(null, 11000, 5), { lines: 4, at: 11000 });
    expect(book.releases).toBe(2);
    expect(book.deepest).toBe(22);
  },
  { hint: "Compare the event's time and identity. Count a release even with null note." },
);

test(
  "Elimination freezes rates. Reports don't mutate later",
  () => {
    const seat = match().seats[0],
      book = subject.ledger();
    Object.assign(seat, { rank: 4, ended: 30000, placed: 60 });
    Object.assign(seat.game, { score: 14500, lines: 24 });
    Object.assign(seat.stats, { sent: 18, cancelled: 12, generated: 30, taken: 8 });
    const snapshot = subject.report(seat, book, 120000);
    expect(snapshot).toMatchObject({
      id: 'me',
      rank: 4,
      placed: 60,
      time: 30000,
      pps: 2,
      apm: 36,
      lpm: 48,
      efficiency: 0.3,
      lines: 24,
      score: 14500,
      sent: 18,
      cancelled: 12,
      generated: 30,
      taken: 8,
    });
    expect(snapshot).not.toHaveProperty('last');
    subject.log(book, receipt(shot(2, { type: 'T', spin: 'full' })), null);
    expect(snapshot.spins).toEqual({});
    expect(snapshot.clears).toEqual([0, 0, 0, 0]);
  },
  { hint: "Use the player's end time. Copy each nested count when publishing." },
);

test(
  'A real spin triple goes from keyboard to scoreboard',
  () => {
    const m = match(),
      seat = m.seats[0],
      book = subject.ledger();
    prepare(seat.game, 'T triple');
    for (const h of tick(m, 1000, ' ', () => undefined)) subject.log(book, h, seat.lastBurst);
    const r = subject.report(seat, book, m.ms);
    expect(r).toMatchObject({ sent: 6, lines: 3, placed: 1, spike: 6, pps: 1, apm: 360 });
    expect(r.spins).toEqual({ T3: 1 });
    expect(r.clears).toEqual([0, 0, 1, 0]);
  },
  {
    hint: 'The viewer reads the same report the tests do. Use the existing stats without adding the send twice.',
  },
);
