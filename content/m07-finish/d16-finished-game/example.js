import * as rules from './src/game.js';

// Should a pause key work on the title screen?
const game = rules.createGame(() => 0.6);
if (rules.startGame && rules.togglePause && rules.gameState) {
  rules.togglePause(game);
  console.log(rules.gameState(game));
  rules.startGame(game);
  rules.togglePause(game);
  console.log(rules.gameState(game));
} else console.log('Try again once the three state functions are exported.');
