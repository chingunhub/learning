import { recordResult } from './src/best.js';

// This little storage object lives only while the example runs.
let saved = null;
const storage = {
  getItem() { return saved; },
  setItem(key, text) { saved = text; },
};
console.log(recordResult(storage, { score: 150, lines: 1 }));
console.log(recordResult(storage, { score: 110, lines: 2 }));
