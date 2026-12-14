import { freeze } from './src/bank.js';
import { field } from './src/field.js';
import { emptyZone, activate } from './src/charge.js';

// The seventh banked line reaches beyond the spare space.
const game = field(19);
const zone = activate(emptyZone(24), 0);
zone.bank = Array.from({ length: 6 }, () => Array(10).fill('I'));
const cells = Array.from({ length: 10 }, (_, col) => ({ row: 19, col, color: 'S' }));
const note = { rows: 1, cells, points: 100, combo: 1, spin: 'none' };
const next = freeze(zone, game, note);
console.log(next?.bank.length, game.grid.length);
