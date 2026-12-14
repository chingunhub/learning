import { options } from './src/future.js';

// Hold is empty. Which queue entry comes next on each path?
const state = { index: 0, hold: null };
const queue = ['Z', 'I', 'O'];
console.log(options(state, queue));
state.hold = 'T';
console.log(options(state, queue));
