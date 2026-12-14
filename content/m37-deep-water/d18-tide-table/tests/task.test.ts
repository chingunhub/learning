import { expect } from 'expect';
import * as subject from '../src/current.js';
import { ribbon } from '../src/sky.js';

test(
  'A pixel contains three rounded heights and full alpha',
  () => {
    const data = new Uint8Array(4);
    expect(subject.pack(data, 1, 0, (_, t, h, l) => [0.5, -0.1, 1.2][l])).toBe(data);
    expect(Array.from(data)).toEqual([128, 0, 255, 255]);
  },
  { hint: 'Signed numbers and fractions need attention before writing to an unsigned byte.' },
);

test(
  'Samples are centred, with three questions at each position',
  () => {
    const calls = [];
    const bytes = new Uint8Array(8);
    subject.pack(bytes, 2.7, 0.6, (...args) => {
      calls.push(args);
      return args[0];
    });
    expect(calls).toEqual(
      [0.25, 0.75].flatMap((x) => [0, 1, 2].map((layer) => [x, 2.7, 0.6, layer])),
    );
    expect([...bytes]).toEqual([64, 64, 64, 255, 191, 191, 191, 255]);
  },
  { hint: 'Use the number of samples in your position formula.' },
);

test(
  'The next frame overwrites the entire same strip',
  () => {
    const bytes = new Uint8Array(20).fill(86);
    const wave = (x, t, h, c) => [t, h, x][c];
    expect(subject.pack(bytes, 0.7, 0.3, wave)).toBe(bytes);
    expect([...bytes.slice(0, 4)]).toEqual([179, 77, 26, 255]);
    expect(subject.pack(bytes, 0.1, 0.5, wave)).toBe(bytes);
    expect([...bytes]).toEqual([
      26, 128, 26, 255, 26, 128, 77, 255, 26, 128, 128, 255, 26, 128, 179, 255, 26, 128, 230, 255,
    ]);
  },
  { hint: 'Advance by four slots per sample, whatever the previous frame contained.' },
);

test(
  'The default comes from the earlier sky module',
  () => {
    const bytes = new Uint8Array(28);
    subject.pack(bytes, 1.27, 0.45);
    for (let i = 0; i < 7; i++) {
      for (let l = 0; l < 3; l++) {
        const n = ribbon((i + 0.5) / 7, 1.27, 0.45, l);
        expect(bytes[4 * i + l]).toBe(Math.round(255 * Math.max(0, Math.min(1, n))));
      }
    }
  },
  { hint: 'Default the last argument to ribbon. Time is already in seconds.' },
);

test(
  'No samples means no questions',
  () => {
    const bytes = new Uint8Array();
    expect(
      subject.pack(bytes, 2, 0, () => {
        throw Error('empty');
      }),
    ).toBe(bytes);
  },
  { hint: 'An empty strip skips the outer loop.' },
);
