import { pack, unpack } from './src/archive.js';

const text = pack({
  start: { seed: 7, puzzle: null },
  frames: 14,
  events: [
    { frame: 2, key: 'C' },
    { frame: 9, key: 'X' },
  ],
});
console.log(text);
console.log(unpack(text));
console.log(unpack(text.replace('[9,', '[2,')));
