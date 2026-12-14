import { expect } from 'expect';
import { assign, defaults } from '../src/bindings.js';
test(
  'Report · The hold key vanished',
  () => {
    const first = assign(defaults, 'drop', 'c');
    const back = assign(first, 'hold', 'c');
    expect([first.drop, first.hold, back.drop, back.hold]).toEqual(['c', ' ', ' ', 'c']);
  },
  { hint: 'A second swap should always return the original two keys.' },
);
