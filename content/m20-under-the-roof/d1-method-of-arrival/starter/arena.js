// Choose a position or change the starting board. The display asks your code for
// a decision, then replays those inputs using the rules from the first course.
import { table } from './viewer.js';
import { boardFrom } from './cpu/scenarios.js';
import { createPiece } from './engine/pieces.js';
import { landingKey } from './cpu/straight.js';

export function scene(label, rows, type, queue = '', hold = null, canHold = false, extra = {}) {
  return {
    label,
    view: {
      grid: boardFrom(rows),
      piece: createPiece(type),
      next: [...queue],
      hold,
      canHold,
      ...extra,
    },
  };
}
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];
const s = scene('Same four cells', mini, 'S', 'IT');
const t = scene('Triple', triple, 'T', 'ZL');
const d = scene('Double', double, 'T', 'SI');
const swap = scene('Pocket T', triple, 'O', 'JL', 'T', true);
const blank = scene('Open well', [], 'T', 'JS');
const first = [
  {
    ...s,
    paths: [
      ['left', 'cw', 'drop'],
      [...Array(17).fill('down'), 'cw', 'drop'],
    ],
  },
  {
    ...t,
    paths: [
      ['left', 'left', ...Array(15).fill('down'), 'right', 'ccw', 'drop'],
      ['ccw', 'drop'],
    ],
  },
  {
    ...d,
    paths: [
      ['cw', ...Array(17).fill('down'), 'cw', 'drop'],
      ['cw', 'drop'],
    ],
  },
];
const power = (m) =>
  (m.perfect ? 100 : 0) + (m.cleared ?? 0) * 10 + ({ full: 4, mini: 2, none: 0 }[m.spin] ?? 0);
export function describe(move) {
  return [
    move.piece.type,
    move.spin !== 'none' ? move.spin + ' spin' : '',
    move.cleared ? move.cleared + (move.cleared === 1 ? ' line' : ' lines') : '',
    move.perfect ? 'Perfect clear' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
function route(move, i) {
  const name = describe(move);
  return {
    label:
      i +
      1 +
      ' · ' +
      (move.moves[0] === 'hold' ? 'Hold · ' : '') +
      name +
      ' · column ' +
      move.piece.col,
    headline: name,
    moves: move.moves,
    info: move.stats
      ? move.stats.holes +
        (move.stats.holes === 1 ? ' hole · ' : ' holes · ') +
        (move.difficult ? 'Difficult' : 'Ordinary')
      : 'Facing ' + move.piece.rotation,
  };
}
export function openArena(step, part) {
  const config = {
    1: { scenes: first },
    2: { scenes: [s, t, d, blank] },
    3: { scenes: [swap, scene('Empty hold', double, 'L', 'TOS', null, true), blank] },
    4: { scenes: [swap, d, s, blank], range: { label: 'B2B', max: 12, value: 4 } },
    5: {
      scenes: [
        scene('Build a triple', triple.slice(1), 'Z', 'TO'),
        scene('Build a double', double.slice(1), 'J', 'TZ'),
        swap,
        blank,
      ],
      range: { label: 'Search budget', max: 16, value: 4 },
    },
  };
  function plan(view, amount, position) {
    if (step === 1) {
      const routes = position.paths.map((moves, i) => {
        const result = part.evidence.trace(view.grid, view.piece, moves);
        return {
          moves,
          label: (i ? 'Route B' : 'Route A') + ' · ' + (moves.length - 1) + ' inputs + drop',
          headline: result ? 'Your call · ' + result.spin : 'No result yet',
          info: result
            ? (result.turned ? 'Turned' : 'Moved') + (result.kicked ? ' · Kick' : '')
            : 'Trace the inputs',
        };
      });
      return { routes };
    }
    if (step === 2) {
      const all = part.arrivals.arrivals(view.grid, view.piece);
      const kinds = new Set(all.map((c) => landingKey(c.piece)));
      all.sort((a, b) => power(b) - power(a));
      return {
        routes: all.map(route),
        note: all.length + ' routes · ' + kinds.size + ' shapes on the board',
      };
    }
    const roots = part.offers.offers(view);
    if (step === 3)
      return {
        routes: roots.sort((a, b) => power(b) - power(a)).map(route),
        note:
          roots.length +
          ' offers · ' +
          roots.filter((r) => r.moves[0] === 'hold').length +
          ' from hold',
      };
    if (step === 4) {
      const rate = (m) => part.master.masterValue(m, amount);
      const best = part.master.bestOf(roots, rate);
      const all = roots.map((m) => ({ ...m, value: rate(m) })).sort((a, b) => b.value - a.value);
      return {
        routes: all.map((m, i) => ({
          ...route(m, i),
          headline: describe(m) + ' · ' + m.value.toFixed(1),
          label:
            (i === 0 ? 'Best · ' : '') +
            m.value.toFixed(1) +
            ' · ' +
            describe(m) +
            ' · column ' +
            m.piece.col,
        })),
        note: best
          ? 'Your pick · ' + describe(best) + ' · value ' + best.value.toFixed(1)
          : 'Implement bestOf to compare.',
      };
    }
    const choice = part.setups.setUp(view, roots, amount);
    if (!choice)
      return {
        routes: [],
        note: 'No plan. Return the strongest immediate move if there is no setup.',
      };
    const routes = [
      { ...route(choice, 0), label: 'First move', headline: 'Play ' + choice.piece.type },
    ];
    if (choice.reply) {
      routes.unshift({
        label: 'Both moves',
        moves: [...choice.moves, ...choice.reply.moves],
        headline: describe(choice.reply),
        info: choice.piece.type + ' builds · T turns',
      });
    }
    return {
      routes,
      note: choice.reply
        ? 'Rewind to see the first piece make the roof.'
        : 'No proven setup. Showing the immediate choice.',
    };
  }
  table({ ...config[step], plan });
}
