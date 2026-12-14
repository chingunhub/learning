import { expect } from 'expect';
import * as subject from '../src/zone.js';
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
import { frame } from '../src/frame.js';
import { act } from '../src/field.js';
import { stageZone } from '../src/zoneStarts.js';
import { emptyZone, activate } from '../src/charge.js';
import { waiting } from '../src/packets.js';
const make = (charge = 0) => ({ ...player('A', 3), zone: emptyZone(charge) });

test(
  'Earn while idle, then request without paying early',
  () => {
    const s = make(5);
    expect(subject.press(s, 300)).toBe(false);
    expect(subject.resolveZone(s, shot(2), 350).outgoing).toBe(1);
    expect(subject.press(s, 400)).toBe(true);
    expect(s.zone).toMatchObject({ charge: 1, quarters: 1, until: 5400 });
    expect(subject.press(s, 500)).toBe(true);
    expect(s.release).toBe(true);
    expect(s.zone.quarters).toBe(1);
    s.game.over = true;
    expect(subject.press(s, 600)).toBe(false);
  },
  { hint: 'An ordinary lock charges the meter. The second press only requests a release.' },
);

test(
  'A quiet lock under shelter and an in-flight packet',
  () => {
    const s = make(13);
    subject.press(s, 0);
    receive(s, 'B', 7, 0);
    expect(subject.resolveZone(s, shot(), 800)).toEqual({ outgoing: 0, cancelled: 0, rise: 0 });
    expect(waiting(s.pending)).toBe(7);
    s.zone.power = 4;
    subject.press(s, 801);
    expect(subject.resolveZone(s, null, 801)).toEqual({ outgoing: 0, cancelled: 4, rise: 0 });
    expect(s.zone).toEqual(emptyZone(1));
    expect(s.release).toBe(false);
    expect(waiting(s.pending)).toBe(3);
  },
  { hint: 'Shelter prevents a rise. It still lets stored power cancel queued rows.' },
);

test(
  'A real deep-bank clear stores the last lock, sends only the balance and survives',
  () => {
    const s = make(),
      other = make();
    stageZone(s, 'Reach 26');
    receive(s, 'other', 5, 0);
    const note = act(s.game, ' ');
    const result = frame([s, other], [{ from: 0, to: 1, note }], 200, subject.resolveZone);
    const total = 18 + 10 + 67;
    expect(s.lastBurst).toMatchObject({ at: 200, lines: 26, total });
    expect(s.lastBurst.bank).toHaveLength(26);
    expect(result[0]).toMatchObject({ cancelled: 5, sent: total - 5, rise: 0 });
    expect(waiting(other.pending)).toBe(total - 5);
    expect(s.game.over).toBe(false);
    expect(s.game.grid).toHaveLength(20);
    expect(s.zone).toEqual(emptyZone());
    expect(subject.resolveZone(s, null, 200).outgoing).toBe(0);
  },
  {
    hint: 'Freeze the last action before checking for a release. Store the receipt, thaw and clear the meter exactly once.',
  },
);

test(
  'A timer expiring mid-flight shifts the pose without spending a turn',
  () => {
    const s = make(7);
    subject.press(s, 100);
    s.zone.bank = Array.from({ length: 10 }, () => Array(10).fill('#eeeeee'));
    s.game.grid = s.game.grid.slice(-16);
    s.game.piece.row = 5;
    expect(subject.resolveZone(s, null, 5099).outgoing).toBe(0);
    expect(subject.resolveZone(s, null, 5100).outgoing).toBe(7);
    expect(s.zone.charge).toBe(1);
    expect(s.game.piece.row).toBe(9);
    expect(s.game.grid).toHaveLength(20);
  },
  {
    hint: 'No note and no blocked spawn means the current piece stays live. Its row changes with the restored grid.',
  },
);

test(
  'Two reasons to stop still produce one receipt',
  () => {
    const s = make();
    stageZone(s, 'Reach 20');
    const note = act(s.game, ' ');
    s.release = true;
    subject.resolveZone(s, note, s.zone.until);
    expect(s.lastBurst.lines).toBe(20);
    expect(s.stats.generated).toBe(s.lastBurst.total);
    expect(subject.resolveZone(s, null, 22000).outgoing).toBe(0);
  },
  { hint: 'Manual release and expiry are two conditions for a single payment.' },
);
