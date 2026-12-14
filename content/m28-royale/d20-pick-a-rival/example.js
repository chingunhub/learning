import { aim } from './src/target.js';

// Pin a target, then knock it out.
const seats = ['red', 'green', 'blue'].map(id => ({
  id, game: { over: false }, placed: 0, mode: 'cycle',
}));
seats[0].pin = 'blue';
console.log(aim(seats, 0));
seats[2].game.over = true;
console.log(aim(seats, 0));
