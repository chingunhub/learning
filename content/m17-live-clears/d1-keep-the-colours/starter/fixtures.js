// Rehearsal positions. Each one is an ordinary Blockfall game, ready for input.
import { createGame, startGame, tryRotate } from './engine/game.js';
import { createPiece } from './engine/pieces.js';
import { collides } from './engine/collision.js';
import { rotateRight } from './engine/rotate.js';
import { COLORS } from './engine/config.js';

export const positions = ['Four', 'Perfect', 'Spin', 'Break', 'Clutch', 'High spawn', 'Free play'];

export function prepare(name, old, streak) {
  let seed = 317;
  const game = createGame(() => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  startGame(game);
  if (!old) game.clearDelay = game.entryDelay = 0;
  if (name === 'Free play') return game;
  game.backToBack = streak;
  game.combo = Math.min(streak, 5);
  game.queue.unshift('T', 'I', 'Z');

  function place(type, turns, row, col) {
    const piece = createPiece(type);
    for (let n = 0; n < turns; n++) piece.shape = rotateRight(piece.shape);
    game.piece = { ...piece, rotation: turns, row, col };
  }
  function fill(into, line) {
    for (let col = 0; col < line.length; col++) {
      game.grid[into][col] = COLORS[line[col]] ?? null;
    }
  }
  if (name === 'High spawn') {
    for (let r = 1; r < 20; r++) fill(r, r < 6 ? '....J.....' : '....JOOT..');
    place('T', 0, 0, 3);
    game.over = collides(game.grid, game.piece);
  } else if (name === 'Spin') {
    fill(17, '......SS..');
    fill(18, 'ZZ..JLLLTT');
    fill(19, 'S..JJJTTTO');
    place('S', 1, 16, 0);
    tryRotate(game, 1);
  } else if (name === 'Perfect' || name === 'Break') {
    if (name === 'Break') fill(17, '....ZZ....');
    fill(18, '..IITTZZOO');
    fill(19, '..SSTTTJOO');
    place('O', 0, 2, 0);
  } else {
    const base = name === 'Clutch' ? 1 : 16;
    if (base === 16) {
      fill(14, '.......TT.');
      fill(15, '...SS.TTTJ');
    }
    ['.IISSZTOOL', '.TTZSZTOOL', '.JJJZZTLLL', '.JOOIIIIST'].forEach((line, i) =>
      fill(base + i, line),
    );
    if (base === 1) {
      for (let r = 5; r < 20; r++) fill(r, 'Z..SS.TTTJ');
    }
    place('I', 1, 0, -2);
  }
  return game;
}
