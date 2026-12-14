import { expect } from 'expect';
import * as subject from '../src/pilot.js';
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

import { roster } from '../src/roster.js';
import { activate, emptyZone } from '../src/charge.js';
const make = () => roster([{ id: 'one', face: 'adaptive', pps: 2 }], 4).seats[0];
const pick = { moves: ['left', 'drop'], style: 'speed', intent: { style: 'speed', age: 3 } };

test(
  "Arm once at the active specialist's speed",
  () => {
    const s = make();
    expect(subject.arm(s, null, 0, 0.5)).toBe(false);
    expect(subject.arm(s, { moves: ['cw'] }, 0, 0.5)).toBe(false);
    expect(subject.arm(s, pick, 100, 0.5)).toBe(true);
    expect(subject.arm(s, pick, 100, 0.5)).toBe(false);
    expect(s.program.index).toBe(0);
    expect(s.program.steps.at(-1).at).toBeCloseTo(100 + 1000 / 2.36);
    expect(s.tactic).toBeNull();
  },
  {
    hint: "The chosen style controls tempo even if the face is Adaptive. Don't replace a busy plan.",
  },
);

test(
  'Keep the pose, release the old keyboard and never fire a stale drop',
  () => {
    const s = make();
    subject.arm(s, pick, 0, 0.5);
    const col = s.game.piece.col;
    expect(subject.drive(s, s.program.steps[0].at)).toBeUndefined();
    expect(s.game.piece.col).toBe(col - 1);
    s.commandQueue.push(' ');
    s.game.moveDir = 1;
    s.game.softDrop = true;
    s.tactic = { style: 'wide' };
    subject.control(s, true);
    expect(s).toMatchObject({
      human: true,
      program: null,
      tactic: null,
      version: 1,
      commandQueue: [],
    });
    expect(s.game).toMatchObject({ moveDir: 0, softDrop: false });
    expect(subject.arm(s, pick, 0, 0.5)).toBe(false);
    expect(subject.drive(s, 2000)).toBeUndefined();
    expect(s.game.piece.col).toBe(col - 1);
    expect(s.game.grid).toEqual(createGrid());
    subject.control(s, false);
    expect(s.version).toBe(2);
    expect(s.human).toBe(false);
  },
  { hint: 'Only discard the inputs, program and tactic. Leave the actual game in place.' },
);

test(
  'Late frames catch up once and commit the successful intent',
  () => {
    const s = make();
    subject.arm(s, pick, 100, 0.5);
    expect(subject.drive(s, 100)).toBeUndefined();
    const note = subject.drive(s, 1000);
    expect(note.kind).toBe('landing');
    expect(s.tactic).toEqual(pick.intent);
    expect(s.last).toEqual(pick);
    expect(s.version).toBe(1);
    expect(subject.drive(s, 1001)).toBeUndefined();
  },
  { hint: 'A loop may run more than one command. Return after the first drop.' },
);

test(
  'A refused movement stops the rest of the script',
  () => {
    const s = make();
    subject.arm(s, { ...pick, moves: [...Array(12).fill('left'), 'drop'] }, 0, 0.5);
    expect(subject.drive(s, 999)).toBeUndefined();
    expect(s.game.piece.col).toBe(0);
    expect(s.game.grid).toEqual(createGrid());
    expect(s.program).toBeNull();
    expect(s.tactic).toBeNull();
    s.game.over = true;
    expect(subject.arm(s, pick, 0, 0.5)).toBe(false);
  },
  { hint: "Don't continue past the first move the board refused." },
);

test(
  'Zone action and release use different return paths',
  () => {
    const s = make();
    s.zone = activate(emptyZone(6), 0);
    subject.arm(s, { ...pick, moves: ['release'] }, 0, 0.5);
    expect(subject.drive(s, 500)).toBeNull();
    expect(s.release).toBe(true);
    expect(s.program).toBeNull();
    const b = make();
    b.zone = emptyZone(6);
    subject.arm(b, { ...pick, moves: ['activate', 'drop'] }, 0, 0.5);
    expect(subject.drive(b, 500).kind).toBe('landing');
    expect(b.zone.quarters).toBe(1);
  },
  {
    hint: 'Activation continues to the next move. Release needs a resolver turn even without a lock.',
  },
);
