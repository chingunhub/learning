// Rehearsals set up a board and replay real inputs. They don't set a clear
// flag or hand the scoring functions an invented result.
import { COLORS } from '../engine/config.js';
import { createPiece } from '../engine/pieces.js';
import { command } from './field.js';

const down = (n) => Array(n).fill('down');
const row = '#####.####';
const shots = {
  'Four': ['I', ['OO........', row, row, row, row], ['cw']],
  'T double': ['T', ['...#......', '###...####', '####.#####'], ['cw', ...down(17), 'cw']],
  'T triple': [
    'T',
    ['....#.....', '..........', '####.#####', '###..#####', '####.#####'],
    ['left', 'left', ...down(15), 'right', 'ccw'],
  ],
  'Mini': ['L', ['###..#####', '####.#####'], [...down(16), 'cw']],
  'Perfect': ['O', ['..########', '..########'], ['left', 'left', 'left', 'left']],
  'Single': ['O', ['..########'], ['left', 'left', 'left', 'left']],
  'Quiet': ['T', [], []],
};
export const shotsList = Object.keys(shots);
export function prepare(game, name, chain = 0, combo = 0) {
  if (!shots[name]) return;
  const [type, rows, inputs] = shots[name];
  const palette = Object.values(COLORS);
  for (const [i, line] of rows.entries()) {
    const y = game.grid.length - rows.length + i;
    game.grid[y] = [...line].map((v, col) =>
      v === '.' ? null : (COLORS[v] ?? palette[(i * 3 + Math.floor(col / 2)) % palette.length]),
    );
  }
  game.piece = createPiece(type);
  game.backToBack = chain;
  game.combo = combo;
  for (const input of inputs)
    if (!command(game, input)) throw Error('Check rehearsal input ' + input);
}
