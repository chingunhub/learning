// The bot can see six previews. A longer tape lets the viewer reveal new
// letters as the turn advances. No hidden letters are passed to the planner.
import { table } from './viewer.js';
import { scene } from './arena.js';
import { timeline } from './replay.js';
import { createPiece } from './engine/pieces.js';

const pair = ['######....', '######....'];
const trio = ['####......', '####......'];
const box = [...pair, ...pair];
const single = scene('One drop', ['####..####', '####..####'], 'O', 'TJ');
const two = scene('Two turns', pair, 'O', 'OJI');
const three = scene('Three turns', trio, 'O', 'OOI');
const knot = scene('Dead end', trio, 'J', 'LT');
const four = scene('Hold to finish', box, 'T', 'JSL', 'I', true);
const book = [
  scene('Bag 4', [], 'T', 'ZSIJOLOLZTSJI', null, true),
  scene('Bag 19', [], 'J', 'LZSTOIOLIJTZS', null, true),
  scene('Off book', [], 'I', 'ZSTLOJ', null, true),
];

function inspect(result, label) {
  return {
    label,
    headline: result.status,
    info: result.used + ' searches · ' + result.hits + ' reused',
    moves: result.plan.flatMap((move) => move.moves),
  };
}
function tenMoves(original, part, budget) {
  const moves = [];
  const reasons = [];
  let view = original;
  for (let turn = 0; turn < 10; turn++) {
    const short = { ...view, next: view.next.slice(0, 6) };
    const pick = part.perfect.perfect(short, part.offers.offers(short), budget);
    if (!pick) break;
    moves.push(...pick.moves);
    reasons.push(pick.reason);
    const last = timeline(original, moves).at(-1);
    if (last.error || last.perfect || !last.view.next.length) break;
    view = {
      ...last.view,
      piece: createPiece(last.view.next[0]),
      next: last.view.next.slice(1),
      canHold: true,
    };
  }
  const done = timeline(original, moves).at(-1).perfect;
  return {
    label: 'Ten-turn trial',
    headline: done ? 'Perfect clear' : 'Trial',
    info: reasons.length + ' turns',
    moves,
    note:
      reasons
        .map((label, i) => {
          if (reasons[i - 1] === label) return null;
          let n = 1;
          while (reasons[i + n] === label) n++;
          return label + (n === 1 ? '' : ' ×' + n);
        })
        .filter(Boolean)
        .join(' → ') || 'Implement the selector to start the trial.',
  };
}
export function openArena(step, part) {
  const plans = {
    6: {
      scenes: [
        two,
        single,
        three,
        knot,
        scene(
          'Scattered',
          ['#.........', '#.........', '#.........', '#.........', '#.........', '#.........'],
          'S',
          'ZI',
        ),
      ],
      range: { label: 'Turns', max: 10, value: 4 },
    },
    7: { scenes: [two, three, knot, single], range: { label: 'Search budget', max: 24, value: 4 } },
    8: { scenes: [knot, four, three, two], range: { label: 'Search budget', max: 60, value: 24 } },
    9: { scenes: book },
    10: {
      scenes: [...book, four, two, scene('Tuck', ['##..######', '#..#######'], 'S', 'IZ')],
      range: { label: 'Finish budget', max: 96, value: 48 },
    },
  };
  function plan(start, amount) {
    const view = { ...start, next: start.next.slice(0, 6) };
    if (step === 6) {
      const lengths = part.area.lengths(view.grid, amount);
      const cells = view.grid.flat().filter(Boolean).length;
      return {
        routes: [
          {
            label: 'Area test',
            moves: [],
            headline: cells + ' cells',
            info: 'Possible turns\n' + (lengths.join(', ') || '—'),
          },
        ],
        note: 'Change a starting cell. This test knows nothing about the shapes.',
      };
    }
    if (step === 7) {
      const out = part.finish.finish(view, 3, amount);
      return {
        routes: [inspect(out, 'Full search')],
        note:
          out.status === 'limit'
            ? 'Stopped early. Increase the budget.'
            : 'Up to 3 turns · full movement search',
      };
    }
    if (step === 8) {
      const cold = part.memo.shortFinish(view, 4, amount, false);
      const warm = part.memo.shortFinish(view, 4, amount, true);
      return {
        routes: [inspect(warm, 'Memory on'), inspect(cold, 'Memory off')],
        note: 'Straight drops · ' + cold.used + ' without memory · ' + warm.used + ' with memory',
      };
    }
    if (step === 9) {
      const plan = part.book.fromBook(view);
      if (!plan) return { routes: [], note: 'No proven opening for these letters and cells.' };
      return {
        routes: [
          {
            label: plan.name,
            headline: plan.name,
            info: plan.plan.length + ' turns',
            moves: plan.plan.flatMap((m) => m.moves),
          },
        ],
        note: 'The shape is reachable. The finish still needs a solution.',
      };
    }
    const result = part.perfect.perfect(view, part.offers.offers(view), amount);
    if (!result) return { routes: [], note: 'Choose a legal fallback to see a decision.' };
    const routes = [
      {
        label: 'Current decision',
        moves: result.plan.length ? result.plan.flatMap((m) => m.moves) : result.moves,
        headline: result.reason,
        info: 'First piece ' + result.piece.type,
      },
    ];
    if (start.next.length > 6) routes.unshift(tenMoves(start, part, amount));
    return { routes };
  }
  table({ ...plans[step], face: 'perfect', plan });
}
