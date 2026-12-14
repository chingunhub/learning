import { table } from './viewer.js';
import { scene, describe } from './arena.js';

const wall = (n, combo = 0) =>
  scene('Wall of ' + n, [...Array(n - 1).fill('######....'), '#########.'], 'I', 'TLO', 'J', true, {
    combo,
  });
const fresh = scene('Empty well', [], 'J', 'LZSTOI', null, true);
const reply = scene('Spin setup', ['#####...##', '######.###'], 'L', 'TJO');
const slot = scene('T in hold', ['.....#....', '#####...##', '######.###'], 'O', 'IJS', 'T', true);
const quad = scene('Four ready', ['##........', ...Array(4).fill('######.###')], 'I', 'ZL');
const gift = scene('Take the win', ['####..####', '####..####'], 'O', 'TL');
const dug = scene(
  'Open shaft',
  ['####.#####', '####.#####', '####.#####', '##.#######'],
  'J',
  'TO',
  'I',
  true,
);
const rescue = scene(
  'Buried gap',
  ['..#.....##', '###...####', '####.#####', '##.#######', '##.#######'],
  'T',
  'JI',
  'O',
  true,
);

function choice(move, index = 0) {
  return {
    label: index + 1 + ' · ' + describe(move) + ' · col ' + move.piece.col,
    headline: move.reason ?? describe(move),
    info:
      move.stats.holes +
      (move.stats.holes === 1 ? ' hole' : ' holes') +
      ' · ' +
      move.moves.length +
      ' inputs',
    moves: move.moves,
  };
}
export function openArena(step, part) {
  const plans = {
    11: { face: 'wide', scenes: [wall(8), fresh, wall(12)] },
    12: {
      face: 'wide',
      scenes: [wall(11), wall(12), { ...wall(6, 3), label: 'Keep a combo' }, gift, fresh],
      range: { label: 'Target height', min: 4, max: 16, value: 12 },
    },
    13: {
      face: 'speed',
      scenes: [slot, reply, quad, fresh, gift],
      range: { label: 'Incoming', max: 9, value: 0 },
    },
    14: {
      face: 'counter',
      scenes: [dug, rescue, gift, fresh],
      range: { label: 'Incoming', max: 12, value: 3 },
    },
  };
  if (step === 14)
    for (const entry of [dug, rescue]) {
      for (const row of entry.view.grid.slice(entry === dug ? -4 : -2)) {
        row.forEach((color, x) => {
          if (color) row[x] = part.counter.GARBAGE;
        });
      }
    }
  function plan(view, limit) {
    const roots = part.offers.offers(view);
    if (step === 11) {
      const current = part.lanes.lanes(view.grid);
      const sorted = roots
        .map((move) => ({ ...move, grade: part.lanes.wallValue(move) }))
        .sort((a, b) => b.grade - a.grade);
      const routes = sorted.map((move, i) => {
        const shape = part.lanes.lanes(move.grid);
        return {
          ...choice(move, i),
          label: move.grade.toFixed(1) + ' · ' + describe(move) + ' · col ' + move.piece.col,
          headline: 'Wall ' + shape.ready + ' · Lane ' + shape.residue,
          info: 'Roughness ' + shape.rough + ' · Peak ' + shape.peak,
        };
      });
      return {
        routes,
        note: 'Start · ' + current.ready + ' ready · ' + current.residue + ' in lane',
      };
    }
    if (step >= 13) view.incoming = limit;
    const winner =
      step === 12
        ? part.wide.wide(view, roots, limit)
        : step === 13
          ? part.speed.speed(view, roots)
          : part.counter.counter(view, roots);
    if (!winner) return { routes: [], note: 'No legal choice yet. Try the board yourself.' };
    const routes = [choice(winner)];
    if (step === 12) {
      const a = part.lanes.lanes(view.grid),
        b = part.lanes.lanes(winner.grid);
      routes[0].info =
        'Ready ' + a.ready + ' → ' + b.ready + '\nLane ' + a.residue + ' → ' + b.residue;
      if (winner.cleared === 1)
        routes[0].note = 'Continuation grade · ' + part.wide.continuation(winner);
    }
    if (step === 13 && winner.reply)
      routes.unshift({
        label: 'Both moves',
        headline: 'Spotted a T',
        info: 'Set up ' + winner.reply.cleared + ' lines',
        moves: [...winner.moves, ...winner.reply.moves],
      });
    if (step === 14) {
      const a = part.counter.inspect(view.grid),
        b = part.counter.inspect(winner.grid);
      routes[0].info =
        'Garbage ' + a.depth + ' → ' + b.depth + '\nCover ' + a.cover + ' → ' + b.cover;
      routes[0].note =
        a.target === null
          ? 'No open garbage row.'
          : 'First gap in column ' + a.target + ' · dug ' + winner.removed;
    }
    return { routes };
  }
  table({ ...plans[step], plan });
}
