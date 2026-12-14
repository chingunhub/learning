import type { Files } from '../api';
import { outlineProject } from './sourceMap';

type Board = (string | null)[][];
type Piece = { type: string; row: number; col: number; color: string; rotation?: number; shape: number[][] };
type Scalar = string | number | boolean | null;
export type Position = {
  piece: Piece | null;
  grid: Board;
  stats: Record<string, Scalar | Scalar[] | Record<string, Scalar | number[]>>;
  hasRandom: boolean;
  frame: number;
};

const fields = [
  'dropTimer',
  'dropInterval',
  'lockTimer',
  'lockResets',
  'lockDelay',
  'moveDir',
  'moveTimer',
  'softDrop',
  'repeatDelay',
  'repeatInterval',
  'softDropInterval',
  'canHold',
  'hold',
  'lastTurn',
  'lastKicked',
  'score',
  'lines',
  'level',
  'combo',
  'backToBack',
  'spins',
  'clearDelay',
  'entryTimer',
  'entryDelay',
  'over',
  'started',
  'paused',
];
const name = /^[IJLOSTZ]$/;
const paint = /^#[a-f0-9]{6}$/i;
function own(obj: unknown, key: string) {
  if (obj && typeof obj === 'object') return Object.getOwnPropertyDescriptor(obj, key)?.value;
}
function list<T>(a: unknown, limit: number, copy: (item: unknown) => T): T[] {
  if (!Array.isArray(a) || a.length > limit) throw new Error('Incomplete array');
  return Array.from({ length: a.length }, (_, i) => copy(own(a, String(i))));
}
function number(n: unknown) {
  if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error('Invalid number');
  return n;
}
function letter(x: unknown) {
  if (typeof x !== 'string' || !name.test(x)) throw new Error('Unknown piece');
  return x;
}
function cell(x: unknown) {
  if (x === null || (typeof x === 'string' && paint.test(x))) return x;
  throw new Error('Unknown colour');
}
function active(obj: unknown): Piece | null {
  if (obj === null) return null;
  const shape = list(own(obj, 'shape'), 4, (r) =>
    list(r, 4, (n) => {
      if (n !== 1 && n !== 0) throw new Error('Invalid shape');
      return Number(n);
    }),
  );
  const rotation = own(obj, 'rotation');
  const color = cell(own(obj, 'color'));
  const row = number(own(obj, 'row')),
    col = number(own(obj, 'col'));
  if (!color || !shape.length || !Number.isInteger(row) || !Number.isInteger(col))
    throw new Error('Invalid piece');
  return {
    type: letter(own(obj, 'type')),
    row,
    col,
    color,
    ...(rotation === undefined ? {} : { rotation: number(rotation) }),
    shape,
  };
}

/** Snapshot plain course fields only. Never run a getter, serialize the preview
 * object wholesale, copy its functions or write into the original simulation. */
export function positionAt(game: unknown, frame: number): Position | undefined {
  try {
    const seen = new Set();
    const grid = list(own(game, 'grid'), 20, (row) => {
      if (seen.has(row)) throw new Error('Shared rows cannot be reproduced as independent ones');
      seen.add(row);
      return list(row, 10, cell);
    });
    if (grid.length !== 20 || grid.some((r) => r.length !== 10)) return;
    const stats: Position['stats'] = {};
    for (const key of fields) {
      const value = own(game, key);
      if (value === undefined) continue;
      if (value === null || typeof value === 'boolean') stats[key] = value;
      else if (key === 'hold') stats[key] = letter(value);
      else stats[key] = number(value);
    }
    const buffer = own(game, 'buffer'),
      clear = own(game, 'clearing'),
      queue = own(game, 'queue');
    if (buffer) stats.buffer = { turn: number(own(buffer, 'turn')), hold: own(buffer, 'hold') === true };
    if (clear === null) stats.clearing = null;
    else if (clear) {
      const spin = own(clear, 'spin');
      stats.clearing = { rows: list(own(clear, 'rows'), 20, number), timer: number(own(clear, 'timer')) };
      if (typeof spin === 'string' && ['none', 'mini', 'full', 'spin'].includes(spin))
        stats.clearing.spin = spin;
      else if (typeof spin === 'boolean') stats.clearing.spin = spin;
    }
    if (queue !== undefined) stats.queue = list(queue, 40, letter);
    if (own(game, 'events') !== undefined) stats.events = [];
    return {
      grid,
      stats,
      piece: active(own(game, 'piece')),
      frame,
      hasRandom: typeof own(game, 'random') === 'function',
    };
  } catch {
    return;
  }
}

// Some versions keep the old piece object through the clear animation.
// The cells have already joined the grid. Displaying it twice looks like a collision.
export function transition(data: {
  over?: unknown;
  started?: unknown;
  clearing?: unknown;
  entryTimer?: unknown;
  paused?: unknown;
}) {
  if (data.over === true) return 'Game over';
  if (data.started === false) return 'Title screen';
  if (data.clearing) return 'Clearing rows';
  if (typeof data.entryTimer === 'number') return 'Entry delay';
  if (data.paused === true) return 'Paused';
  return '';
}

export function covers(piece: Piece | null, row: number, col: number) {
  return piece?.shape[row - piece.row]?.[col - piece.col] === 1;
}

export type Experiment = { fn: string; title: string; file: string; prompt: string };

const possible = [
  ['update', 'Advance time', 'game', 'Will the piece move? How much time will be left?'],
  ['tryMove', 'Move one square', 'game', 'Will the piece move? Which cell would stop it?'],
  ['tryRotate', 'Turn the piece', 'game', 'Will the turn fit here? Where will the centre end up?'],
  [
    'dropDistance',
    'Measure the drop',
    'collision',
    'How far can this piece travel without landing inside another block?',
  ],
  ['collides', 'Test a collision', 'collision', 'Which of the four cells will the loop visit last?'],
  [
    'spinKind',
    'Recognise a spin',
    'collision',
    'Which directions are blocked? Can changing one square change the call?',
  ],
  ['isWedged', 'Check for room', 'collision', 'Which direction, if any, is still open?'],
  ['fullRows', 'Find full rows', 'grid', 'Which row numbers will the scan report?'],
  ['handleKey', 'Press one key', 'input', 'Which state will receive the key? Which fields will it change?'],
  [
    'pieceCells',
    'List the four cells',
    'pieces',
    'Which coordinates come from the piece and which come from its position?',
  ],
] as const;

export function experiments(files: Files, position: Position, focus: string[]): Experiment[] {
  const symbols = outlineProject(files);
  const phase = transition(position.stats);
  const preferred =
    phase && ['Title screen', 'Paused', 'Game over'].includes(phase)
      ? 'handleKey'
      : phase
        ? 'update'
        : focus.includes('src/kicks.js') || focus.includes('src/rotate.js')
          ? 'tryRotate'
          : focus.includes('src/collision.js')
            ? files['src/collision.js'].includes('spinKind')
              ? 'spinKind'
              : files['src/collision.js'].includes('dropDistance')
                ? 'dropDistance'
                : 'collides'
            : focus.includes('src/input.js')
              ? 'handleKey'
              : 'update';
  const relevance = (m: Experiment) => (m.fn === preferred ? 2 : Number(focus.includes(m.file)));
  return possible
    .flatMap(([fn, title, module, prompt]) => {
      const file = 'src/' + module + '.js';
      if ((phase || !position.piece) && !['update', 'handleKey', 'fullRows'].includes(fn)) return [];
      if (!symbols.some((s) => s.name === fn && s.file === file)) return [];
      const question =
        fn !== 'update'
          ? ''
          : phase === 'Clearing rows'
            ? 'Will the rows still be visible after this update?'
            : phase === 'Entry delay'
              ? 'Does this frame reach the next piece? Which input will it use?'
              : phase
                ? 'Can the timer advance in this state?'
                : '';
      return [{ fn, title, file, prompt: question || prompt }];
    })
    .sort((left, right) => relevance(right) - relevance(left));
}

export type Options = { key: string; direction: number; dt: number };
export function moveExample(position: Position, action: Experiment, options: Options) {
  const { fn, file } = action;
  const { piece, grid, stats, hasRandom, frame } = position;
  const json = (v: unknown) => JSON.stringify(v);
  const rows = grid.map((row) => '  ' + json(row)).join(',\n');
  const board = '[\n' + rows + '\n]';
  const intro = [
    `import { ${fn} } from './${file}';`,
    '',
    `// Frame ${frame}. This is a copy. You can change it.`,
  ];
  const focus = [file];
  const print = (expr: string) => intro.push('console.log(' + expr + ');');
  if (fn === 'pieceCells') {
    intro.push('const piece = ' + json(piece) + ';');
    print('pieceCells(piece)');
  } else if (file === 'src/collision.js' || fn === 'fullRows') {
    intro.push('const grid = ' + board + ';');
    if (fn !== 'fullRows') intro.push('const piece = ' + json(piece) + ';');
    if (fn === 'spinKind') {
      intro.push(
        'const lastTurn = ' + json(stats.lastTurn) + ';',
        'const kicked = ' + json(stats.lastKicked) + ';',
      );
      print('spinKind(grid, piece, lastTurn, kicked)');
    } else if (fn === 'fullRows') print('fullRows(grid)');
    else print(fn + '(grid, piece)');
  } else {
    if (fn === 'tryRotate' || fn === 'handleKey') focus.push('src/kicks.js');
    if (fn === 'handleKey') focus.push('src/game.js');
    if (fn === 'tryMove') focus.push('src/collision.js');
    // Put the piece and clocks first, so a large grid never crowds them
    // out of a snapshot. Only new events and future random draws are simulated.
    const important = [
      'dropTimer',
      'dropInterval',
      'started',
      'paused',
      'over',
      'clearing',
      'entryTimer',
      'buffer',
      'score',
      'lines',
    ];
    const others = Object.keys(stats).filter((k) => !important.includes(k));
    const line = (name: string) => '  ' + name + ': ' + json(stats[name]) + ',';
    intro.push(
      'const game = {',
      '  piece: ' + json(piece) + ',',
      ...important.filter((key) => stats[key] !== undefined).map(line),
      '  grid: ' + board.replaceAll('\n', '\n  ') + ',',
      ...others.map(line),
    );
    if (hasRandom) intro.push('  random: () => 0.5, // fixed for any new bag');
    intro.push('};', '');
    const dir = options.direction;
    const args =
      fn === 'update'
        ? String(options.dt)
        : fn === 'tryMove'
          ? dir === 0
            ? '1, 0'
            : '0, ' + dir
          : fn === 'tryRotate'
            ? String(dir)
            : json(options.key);
    intro.push(fn + '(game, ' + args + ');');
    print("'Row', game.piece?.row, 'Column', game.piece?.col");
    if (fn === 'update') print("'Timer', game.dropTimer");
    if (stats.clearing !== undefined) print("'Clearing', game.clearing?.rows ?? null");
    if (stats.entryTimer !== undefined) print("'Entry', game.entryTimer, 'Buffer', game.buffer");
    if (fn === 'tryRotate') print("'Shape', game.piece?.shape");
    if (fn === 'handleKey' && stats.score !== undefined) print("'Score', game.score, 'Lines', game.lines");
  }
  return { source: intro.join('\n'), focus };
}
