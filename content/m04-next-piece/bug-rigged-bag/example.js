import { shuffle } from './src/bag.js';

const letters = ['L', 'T'];
const first = shuffle(letters, () => 0);
const last = shuffle(letters, () => 0.99);
console.log([first.join(''), last.join(''), letters.join('')]);
