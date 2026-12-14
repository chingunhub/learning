import { makeWorld } from './src/rules.js';
import { drive } from './src/drive.js';

const world = makeWorld({ seed: 42, puzzle: null });
world.game.dropTimer = 480;
drive(world, null);
console.log(world.game.piece.row, world.game.dropTimer);
drive(world, 'X');
console.log(world.locks, world.last?.type);
