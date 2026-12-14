import { expect } from 'expect';
import * as subject from '../src/lobby.js';
const player = (id, code = '') => ({ id, name: 'Player_' + id, code });
const pair = () => [player('a'), player('b')];

test(
  'Lobby records are independent of the waiting list',
  () => {
    const ps = pair();
    const room = subject.table(ps, 7);
    expect(room).toEqual({
      number: 7,
      players: [
        { id: 'a', name: 'Player_a', ready: false },
        { id: 'b', name: 'Player_b', ready: false },
      ],
      rule: 'Duel',
      phase: 'lobby',
    });
    room.players[0].name = 'new';
    expect(ps[0].name).toBe('Player_a');
  },
  { hint: 'Take only id and name into fresh seat objects.' },
);

test(
  'A new host rule cancels a pending confirmation',
  () => {
    const room = subject.table(pair(), 2);
    subject.ready(room, 'b', true);
    for (const [who, rule] of [
      ['b', 'Zone'],
      ['a', 'Other'],
      ['a', 'Duel'],
      ['c', 'Crossfire'],
    ])
      expect(subject.configure(room, who, rule)).toBe(false);
    expect(room.players[1].ready).toBe(true);
    expect(subject.configure(room, 'a', 'Zone')).toBe(true);
    expect(room.rule).toBe('Zone');
    expect(room.players.map((p) => p.ready)).toEqual([false, false]);
    subject.ready(room, 'a', true);
    expect(subject.configure(room, 'a', 'Crossfire')).toBe(true);
    expect(room.players[0].ready).toBe(false);
  },
  { hint: 'Check authority and a real rule change before invalidating consent.' },
);

test(
  "Readiness isn't a toggle",
  () => {
    const room = subject.table(pair(), 1);
    for (const v of [true, true, false]) expect(subject.ready(room, 'b', v)).toBe(false);
    expect(subject.ready(room, 'x', true)).toBe(false);
    expect(subject.ready(room, 'a', 'true')).toBe(false);
    expect(room.players.every((p) => !p.ready)).toBe(true);
  },
  { hint: 'Assign the supplied boolean. Ignore outsiders and wrong types.' },
);

test(
  'The second player starts one round exactly once',
  () => {
    const room = subject.table(pair(), 3);
    expect(subject.ready(room, 'b', true)).toBe(false);
    expect(subject.ready(room, 'a', true)).toBe(true);
    expect(room.phase).toBe('live');
    expect(subject.ready(room, 'a', true)).toBe(false);
    expect(subject.ready(room, 'b', false)).toBe(false);
    expect(subject.configure(room, 'a', 'Zone')).toBe(false);
    expect(room.rule).toBe('Duel');
    expect(room.players.every((p) => p.ready)).toBe(true);
  },
  { hint: 'Leave the lobby phase immediately on the second yes.' },
);
