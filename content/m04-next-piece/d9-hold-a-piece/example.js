import * as rules from './src/game.js';

// Does a second hold use another piece?
const game = rules.createGame(() => 0.4);
if (rules.holdPiece) {
  rules.holdPiece(game);
  console.log(game.piece.type, game.hold, game.queue);
  rules.holdPiece(game);
  console.log(game.piece.type, game.hold, game.queue);
} else {
  console.log('Export holdPiece in game.js to try both holds.');
}
