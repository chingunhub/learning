import { expect } from 'expect';
import * as subject from '../src/bindings.js';

const { defaults } = subject;
test('Accept only named arrows, Space and playable lower-case letters', () => {
  for (const key of [
    ' ',
    'ArrowLeft',
    'ArrowUp',
    'ArrowDown',
    'ArrowRight',
    'a',
    'v',
    'x',
    'z',
    'b',
  ])
    expect(subject.available(key)).toBe(true);
  for (const key of [
    'r',
    'p',
    'A',
    'Bar',
    'Arrow',
    'Shift',
    'Enter',
    '4',
    '\t',
    '',
    null,
    2,
    ['x'],
  ])
    expect(subject.available(key)).toBe(false);
});
test('Swapping an occupied key leaves the old layout intact', () => {
  const next = subject.assign(defaults, 'drop', 'c');
  expect(next).toEqual({ ...defaults, drop: 'c', hold: ' ' });
  expect(subject.assign(next, 'clockwise', ' ')).toEqual({
    ...next,
    hold: 'ArrowUp',
    clockwise: ' ',
  });
  expect(next.hold).toBe(' ');
  expect(defaults.hold).toBe('c');
});
test('A free key changes only its new owner', () => {
  const next = subject.assign(defaults, 'flip', 'f');
  expect(next).toEqual({ ...defaults, flip: 'f' });
  expect(subject.assign(next, 'flip', 'a')).toEqual(defaults);
});
test('Reserved keys, bad names and unchanged choices do nothing', () => {
  for (const [action, key] of [
    ['drop', 'p'],
    ['soft', 'r'],
    ['toString', 'd'],
    ['lose', 'j'],
    ['zone', 'v'],
  ]) {
    expect(subject.assign(defaults, action, key)).toBe(defaults);
  }
});
test('The modern layout still gives the engine familiar commands', () => {
  const changed = { ...defaults, hold: ' ', drop: 'j', zone: 'x', right: 'd' };
  for (const [key, signal] of [
    ['j', ' '],
    [' ', 'c'],
    ['x', 'v'],
    ['d', 'ArrowRight'],
    ['c', null],
    ['v', null],
    ['ArrowRight', null],
    ['Shift', 'Shift'],
    ['Escape', null],
  ])
    expect(subject.translate(changed, key)).toBe(signal);
  expect(subject.translate(defaults, 'x')).toBe('x');
  expect(subject.translate(changed, 'ArrowLeft')).toBe('ArrowLeft');
});
