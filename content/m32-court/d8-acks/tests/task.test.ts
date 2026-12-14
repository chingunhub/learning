import { expect } from 'expect';
import * as subject from '../src/inbox.js';
const player = (id, code = '') => ({ id, name: 'Player_' + id, code });
const pair = () => [player('a'), player('b')];
import { table } from '../src/lobby.js';
const match = (rule = 'Duel') => ({ ...table(pair(), 1), rule, phase: 'live' });
import { round, advance } from '../src/round.js';
const key = (seq, changes = {}) => ({ kind: 'input', round: 1, seq, key: ' ', ...changes });

test(
  'The first key is waiting, never acknowledged early',
  () => {
    const b = subject.inbox(1);
    const k = key(1);
    expect(subject.accept(b, k)).toBe(true);
    k.key = 'z';
    expect(b).toEqual({ round: 1, last: 1, ack: 0, queued: [{ seq: 1, key: ' ' }] });
    expect(subject.supply(b, { commandQueue: [] })).toBe(' ');
    expect(b.queued).toHaveLength(1);
  },
  { hint: 'Copy the key and sequence. A read does not consume anything.' },
);

test(
  'Old rounds, gaps, wrong kinds and retries leave no mark',
  () => {
    const b = subject.inbox(1);
    subject.accept(b, key(1));
    const before = structuredClone(b);
    for (const k of [key(1), key(3), key(2, { round: 2 }), key(2, { kind: 'ready' })])
      expect(subject.accept(b, k)).toBe(false);
    expect(b).toEqual(before);
  },
  { hint: 'Require exactly the next sequence and an input for this round.' },
);

test(
  'Backlog is bounded without burning a sequence number',
  () => {
    const b = subject.inbox(1),
      seat = { commandQueue: [] };
    for (let i = 1; i <= 12; i++) expect(subject.accept(b, key(i))).toBe(true);
    expect(subject.accept(b, key(13))).toBe(false);
    subject.confirm(b, seat);
    expect(b.ack).toBe(1);
    expect(subject.accept(b, key(13))).toBe(true);
    expect(b.queued).toHaveLength(12);
  },
  { hint: 'Update last only after the command can actually enter.' },
);

test(
  'One gravity lock and one queued hard drop make exactly two pieces',
  () => {
    const world = round(match('Crossfire'), 7),
      seat = world.match.seats[0],
      box = subject.inbox(1);
    seat.game.piece.row = 16;
    seat.game.lockTimer = 499;
    subject.accept(box, key(1));
    const tick = () =>
      advance(
        world,
        20,
        () => [subject.supply(box, seat)],
        () => subject.confirm(box, seat),
      );
    tick();
    expect(seat.placed).toBe(1);
    expect(seat.commandQueue).toEqual([' ']);
    expect(box.ack).toBe(0);
    expect(subject.supply(box, seat)).toBeUndefined();
    tick();
    expect(box.ack).toBe(1);
    expect(box.queued).toHaveLength(0);
    tick();
    expect(seat.placed).toBe(2);
    expect(subject.supply(box, seat)).toBeUndefined();
  },
  {
    hint: 'If the engine still holds a key after a lock, skip the next supply. Confirm only once it empties.',
  },
);
