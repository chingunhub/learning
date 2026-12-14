import { HEIGHT, WIDTH, validPuzzle } from './rules.js';

export function rowCode(row) {
  let value = 0;
  for (const cell of [...row].reverse()) value = value * 2 + (cell === '#' ? 1 : 0);
  return value.toString(36).padStart(2, '0');
}

export function share(puzzle) {
  if (!validPuzzle(puzzle)) return null;
  const tag = puzzle.goal === 'spin' ? 'T' : 'P';
  return ['BF1', tag, puzzle.queue, puzzle.rows.map(rowCode).join('')].join(':');
}

export function readCode(text) {
  if (typeof text !== 'string') return null;
  const fields = text.trim().split(':');
  const [version, tag, queue, body] = fields;
  if (fields.length !== 4 || version !== 'BF1' || !['P', 'T'].includes(tag)) return null;
  if (body.length !== HEIGHT * 2 || !/^[0-9a-z]+$/.test(body)) return null;
  const rows = [];
  for (let i = 0; i < body.length; i += 2) {
    const value = parseInt(body.slice(i, i + 2), 36);
    if (value >= 2 ** WIDTH) return null;
    const bits = value.toString(2).padStart(WIDTH, '0');
    rows.push(bits.replaceAll('0', '.').replaceAll('1', '#'));
  }
  const puzzle = { rows, queue, goal: tag === 'T' ? 'spin' : 'perfect' };
  return validPuzzle(puzzle) ? puzzle : null;
}
