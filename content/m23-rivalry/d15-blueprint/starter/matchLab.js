import { table } from './viewer.js';
import { scene } from './arena.js';
import { landingKey } from './cpu/straight.js';

const cap = scene('Early I', [], 'I', 'ZSTLOJO', null, true);
const wing = scene('Early hold', [], 'T', 'IOZLJSZ', null, true);
const triple = scene(
  'Triple',
  ['....#.....', '..........', '####.#####', '###..#####', '####.#####'],
  'O',
  'SJL',
  'T',
  true,
);
const well = scene('6–3', ['##......##', '######.###', '######.###'], 'L', 'OJ', 'I', true);
const lane = scene(
  '4-Wide',
  [...Array(11).fill('######....'), '#########.'],
  'I',
  'TLO',
  'J',
  true,
);
const finish = scene('Two moves', ['######....', '######....'], 'O', 'OJL');
const quad = scene('Four rows', ['###.......', ...Array(4).fill('######.###')], 'I', 'LJ');
const chip = scene('Two scores', ['###..#####', '####.#####'], 'S', 'TO');
const garbage = scene('Pressure', ['###.######', '####.#####', '####.#####'], 'I', 'ZT');
const profiles = ['master', 'perfect', 'wide', 'speed', 'counter', 'adaptive', 'stacker'];

function signature(moves) {
  return moves
    .map((m) => landingKey(m.piece) + '/' + m.spin)
    .sort()
    .join(';');
}
function sample(search, view) {
  const t = performance.now();
  const list = search(view.grid, view.piece);
  return { time: performance.now() - t, key: signature(list) };
}
export function openArena(step, part) {
  const views = [cap, wing, well, lane, garbage, finish, triple, quad, chip];
  for (const row of garbage.view.grid.slice(-3)) {
    row.forEach((c, i) => {
      if (c) row[i] = part.counter.GARBAGE;
    });
  }
  function byBot(view, name, limit) {
    const choice = part.choose.choose(view, name, { searches: limit });
    if (!choice) return null;
    return {
      label: name + ' · ' + choice.style + ' · ' + choice.reason,
      face: name,
      headline: choice.style,
      info: choice.reason + '\n' + choice.work.used + ' full · ' + choice.work.cheap + ' cheap',
      moves: choice.moves,
    };
  }
  const choices = {
    15: { scenes: [cap, wing, scene('No T', [], 'I', 'SOLJZ', null, true), garbage] },
    16: {
      scenes: [well, lane, garbage, finish, triple, quad],
      face: 'adaptive',
      range: { label: 'Incoming', max: 16, value: 0 },
    },
    17: { scenes: [chip, triple, well, cap], range: { label: 'Full searches', max: 2, value: 2 } },
    18: { scenes: views, range: { label: 'Full searches', max: 8, value: 7 } },
  };

  function plan(view, amount) {
    if (step === 15) {
      const choice = part.blueprint.blueprint(view);
      if (!choice) return { routes: [], note: 'No proven opening for this board and queue.' };
      return {
        routes: [
          {
            label: 'Whole opening',
            moves: choice.route,
            headline: choice.name,
            info: 'Proven spin',
          },
          {
            label: 'First move',
            moves: choice.moves,
            headline: choice.name,
            info: 'Commit just this',
          },
        ],
      };
    }
    if (step === 16) {
      const roots = part.offers.offers(view);
      const fresh = part.adaptive.adapt({ ...view, incoming: amount }, roots);
      const busy = part.adaptive.adapt({ ...view, incoming: amount }, roots, {
        style: 'wide',
        age: 2,
      });
      return {
        routes: [fresh, busy].map((intent, i) => ({
          label: i ? '2 locks as 4-Wide' : 'Fresh decision',
          moves: [],
          face: intent.style,
          headline: intent.style,
          info: intent.why + ' · age ' + intent.age,
        })),
        note: 'Only choose the next coach here. No move has been committed.',
      };
    }
    if (step === 17) {
      const meter = part.budget.makeBudget(amount);
      const roots = part.offers.offers(view, meter.search);
      const work = meter.report();
      roots.sort((a, b) => b.cleared - a.cleared || Number(b.difficult) - Number(a.difficult));
      return {
        routes: roots.map((m, i) => ({
          label:
            i + 1 + ' · ' + m.piece.type + ' · ' + (m.spin ?? 'none') + ' · column ' + m.piece.col,
          moves: m.moves,
          headline: m.cleared + ' lines',
          info: work.used + ' full\n' + work.cheap + ' cheap',
        })),
        note: 'Measure checks identical outcomes before comparing median times.',
      };
    }
    return {
      routes: profiles.map((name) => byBot(view, name, amount)).filter(Boolean),
      note: 'Compare the same board. The active style can change on Adaptive.',
    };
  }

  async function test(view) {
    const before = part.arrivals.arrivals;
    const after = part.budget.skySearch;
    const times = [[], []];
    for (let i = 0; i < 10; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const a = sample(i % 2 ? before : after, view);
      const b = sample(i % 2 ? after : before, view);
      if (!a.key || a.key !== b.key)
        return 'The sets of cells and spin kinds differ. Check correctness first.';
      if (i) {
        times[1 - (i % 2)].push(a.time);
        times[i % 2].push(b.time);
      }
    }
    const ms = (list) => list.sort((a, b) => a - b)[4].toFixed(2);
    return (
      'Same outcomes · median of 9 here · full ' +
      ms(times[0]) +
      ' ms · sky ' +
      ms(times[1]) +
      ' ms'
    );
  }
  table({ ...choices[step], plan, test: step === 17 ? test : null });
}
