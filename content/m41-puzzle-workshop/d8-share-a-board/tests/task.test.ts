import { expect } from 'expect';

import { rowCode, share, readCode } from '../src/code.js';

const blank = '..........';
const perfect = { goal: 'perfect', queue: 'I', rows: [...Array(7).fill(blank), '###....###'] };
const spin = {
  goal: 'spin',
  queue: 'T',
  rows: [...Array(5).fill(blank), '...#......', '###...####', '####.#####'],
};
const pair = { goal: 'perfect', queue: 'OO', rows: [...Array(6).fill(blank), '##....####', '##....####'] };

test(
  'The left edge weighs 512 and the right edge weighs one',
  () => {
    expect(rowCode('#.........')).toBe('e8');
    expect(rowCode('.........#')).toBe('01');
    expect(rowCode(blank)).toBe('00');
    for (let i = 0; i < 1024; i++) {
      const row = i.toString(2).padStart(10, '0').replaceAll('1', '#').replaceAll('0', '.');
      expect(rowCode(row)).toBe(i.toString(36).padStart(2, '0'));
    }
  },
  { hint: 'Double the accumulated number as you read each bit from the left.' },
);

test(
  'Every row has a fixed place and orientation',
  () => {
    expect(share(perfect)).toBe('BF1:P:I:00000000000000p3');
    expect(share(spin)).toBe('BF1:T:T:00000000001spbrj');
    expect(readCode('  BF1:T:T:00000000001spbrj ')).toEqual(spin);
    const asymmetric = { ...pair, rows: ['.........#', blank, '#.........', blank, ...pair.rows.slice(4)] };
    expect(readCode(share(asymmetric))).toEqual(asymmetric);
  },
  { hint: 'Keep all eight rows and use two base-36 digits per row.' },
);

test(
  'Reject hostile or ambiguous fields',
  () => {
    for (const s of [
      null,
      123,
      '',
      'BF1:P:I:0',
      'BF1:P:I:00000000000000zz',
      'BF1:P:I:000000000000000!',
      'BF1:P:I:00000000000000sf',
      'BF1:T:O:0000000000000000',
      'BF2:P:I:00000000000000p3',
      'BF1:P:I:00000000000000p3:',
      'BF1:X:I:0000000000000000',
      'BF1:P:IIIII:0000000000000000',
    ])
      expect(readCode(s)).toBeNull();
  },
  { hint: 'A pair must be two legal digits and represent at most ten bits. Reject full lines as well.' },
);

test(
  'Only valid boards can be shared',
  () => {
    for (const p of [
      null,
      {},
      { ...pair, queue: 'A' },
      { ...spin, queue: 'TO' },
      { ...pair, rows: [blank] },
      { ...spin, rows: Array(8).fill('##########') },
    ])
      expect(share(p)).toBeNull();
  },
  { hint: 'Ask validPuzzle before you read the queue or rows.' },
);
