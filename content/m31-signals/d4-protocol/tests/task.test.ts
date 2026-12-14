import { expect } from 'expect';
import * as subject from '../src/protocol.js';
const read = (data) => subject.decode(JSON.stringify(data));
const input = (changes = {}) => read({ kind: 'input', round: 2, seq: 1, key: ' ', ...changes });

test(
  'Broken text and unknown forms stop at the boundary',
  () => {
    for (const text of [
      null,
      7,
      'null',
      '[]',
      '{',
      '{}',
      '{"kind":"move"}',
      ' '.repeat(513) + '{"kind":"leave"}',
    ])
      expect(subject.decode(text)).toBeNull();
    expect(read({ kind: 'leave', id: 77 })).toEqual({ kind: 'leave' });
  },
  { hint: 'Check type and length before parsing. Only the four known kinds belong here.' },
);

test(
  'Names and codes have different rules',
  () => {
    const packet = { kind: 'join', name: '  Player_1 ', code: '  ab4c ' };
    expect(read(packet)).toEqual({ kind: 'join', name: 'Player_1', code: 'AB4C' });
    expect(read({ ...packet, code: ' ' })).toMatchObject({ code: '' });
    for (const name of ['a', 'waytoolongforthis', 'no spaces', 'xx.', 2])
      expect(read({ ...packet, name })).toBeNull();
    for (const code of ['abc', '1_23', '12345', 10]) expect(read({ ...packet, code })).toBeNull();
  },
  { hint: 'Trim before length checks. Uppercase the code, preserve the name.' },
);

test(
  'Ready requires a real boolean',
  () => {
    expect(read({ kind: 'ready', value: false, seat: 0 })).toEqual({ kind: 'ready', value: false });
    expect(read({ kind: 'ready', value: true })).toEqual({ kind: 'ready', value: true });
    for (const value of [0, 'true', null]) expect(read({ kind: 'ready', value })).toBeNull();
  },
  { hint: 'Check the type. False is a valid request.' },
);

test(
  'Commands never contain a claimed score, ownership or attack',
  () => {
    for (const key of [' ', 'ArrowLeft', 'up:ArrowDown', 'v', 'z'])
      expect(input({ key, seat: 'a', score: 500, attack: 5 })).toEqual({
        kind: 'input',
        key,
        round: 2,
        seq: 1,
      });
    for (const key of ['p', 'Escape', 'handoff', 'r', 'Enter', 'space', '', null, 3])
      expect(input({ key })).toBeNull();
  },
  { hint: 'Return only the four input fields. The space bar is exactly one space.' },
);

test(
  'Round and sequence are real, positive, exact integers',
  () => {
    for (const n of [0, -1, 2.1, '3', 1e20]) {
      expect(input({ seq: n })).toBeNull();
      expect(input({ round: n })).toBeNull();
    }
  },
  { hint: 'Check both numbers independently with Number.isSafeInteger.' },
);
