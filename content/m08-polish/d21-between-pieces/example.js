import { handleKey } from './src/input.js';

// The game is between pieces. Change the order of the turns.
const game = { started: true, buffer: {}, entryTimer: 60 };
game.clearing = { rows: [18, 19], timer: 0 };
handleKey(game, 'ArrowUp');
handleKey(game, 'z');
handleKey(game, 'ArrowLeft');
console.log(game);
