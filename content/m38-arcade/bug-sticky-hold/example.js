import { assign, defaults } from './src/bindings.js';

const first = assign(defaults, 'drop', 'c');
console.log(first.drop, JSON.stringify(first.hold));
const back = assign(first, 'hold', 'c');
console.log(JSON.stringify(back.drop), back.hold);
