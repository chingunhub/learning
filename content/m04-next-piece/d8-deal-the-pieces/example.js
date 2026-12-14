import { shuffle } from './src/bag.js';

// Fix the random number so you can predict each swap.
const bag = ['T', 'S', 'L', 'O'];
const random = () => 0.25;
const result = shuffle(bag, random);
console.log(bag, result);
