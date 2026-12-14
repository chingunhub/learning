import { table } from './viewer.js';
import { scene } from './arena.js';
import { straightDrops } from './cpu/straight.js';

const shallow = scene('Two squares', ['######....', '######....'], 'O', 'OJL');
const long = scene(
  'Seven to empty',
  ['.....##...', '....###...', '...####...', '....###...'],
  'J',
  'OLOLZT',
  'I',
  true,
);
const atWall = scene('Save a corner', [], 'Z', 'SIJOLO', 'T', true);
const far = scene(
  'Five before the T',
  ['#.........', '##......##', '######.###'],
  'Z',
  'TLJITS',
  'S',
  true,
);
const shelf = scene('One more lip', ['###...####', '####.#####'], 'Z', 'TILOSJ');
const high = scene(
  'Triple',
  ['....#.....', '..........', '####.#####', '###..#####', '####.#####'],
  'T',
  'IOJLZS',
  null,
  true,
);
const turn = scene('Double', ['...#......', '###...####', '####.#####'], 'T', 'SIJOZL', null, true);
const crowded = scene(
  'Covered well',
  ['#.....####', '####.#####', '####.#####', '####.#####', '####.#####'],
  'I',
  'TLSOJZ',
  null,
  true,
);
const mirror = scene(
  'Right side',
  ['.....#....', '..........', '#####.####', '#####..###', '#####.####'],
  'T',
  'IOJLZS',
  null,
  true,
);
const scenes = {
  22: [atWall, far, shallow, long],
  23: [long, shallow, atWall, crowded],
  24: [high, mirror, turn, shelf, far],
  25: [far, shelf, high, long],
  26: [far, long, high, crowded],
};

export function openArena(step, p) {
  const space = step < 24;
  const face = space ? 'perfect' : 'master';
  const ranges = {
    22: { label: 'Width', max: 18, min: 1, value: 10 },
    23: { label: 'Budget', max: 1600, min: 0, value: 740, step: 10 },
    25: { label: 'Build turns', max: 6, min: 1, value: 5 },
    26: { label: 'Incoming', max: 18, min: 0, value: 0 },
  };
  // A projected branch is a picture. For display we walk the *old* legal
  // input search again to see whether it can actually reproduce each picture.
  function reconstruct(plan, size) {
    if (!plan?.path?.length) return null;
    let v = plan.after;
    const moves = plan.moves.slice();
    for (const goal of plan.path.slice(1)) {
      if (!v) return null;
      const match = p.offers.offers(v, straightDrops).find((m) => {
        const hold = m.moves[0] === 'hold' ? v.piece.type : v.hold;
        return hold === goal.hold && p.patterns.pack(m.grid).join(',') === goal.rows.join(',');
      });
      if (!match) return null;
      moves.push(...match.moves);
      v = match.after;
    }
    if (size) {
      const finish =
        v &&
        p.offers
          .offers(v, p.budget.skySearch)
          .find((m) => m.piece.type === 'T' && m.cleared === size && m.spin === 'full');
      if (!finish) return null;
      moves.push(...finish.moves);
    }
    return moves;
  }
  function route(label, pick, info = '') {
    return { label, headline: label, info, moves: pick?.moves ?? [], face };
  }
  function plan(view, amount) {
    const roots = p.offers.offers(view, p.budget.skySearch);
    const routes = [];
    if (step === 22) {
      const list = p.packing.candidates(view, roots, 4) ?? [];
      if (!list.length) return { routes, note: 'No candidate under this ceiling.' };
      const best = p.packing.project(list, view.next, amount);
      if (best) routes.push(route('Three turns ahead', best, amount + ' branches per depth'));
      routes.push(route('Greedy choice', list[0].move, 'Value ' + list[0].value));
      return {
        routes,
        note: 'Choose a route above the board. Preview the first real placement of each plan.',
      };
    }
    if (step === 23) {
      const idea = p.box.box(view, roots, amount);
      if (!idea)
        return { routes, note: 'No eligible forecast. Try a lower stack or finish box().' };
      const moves = reconstruct(idea);
      if (moves)
        routes.push(
          route('Proof · ' + idea.path.length + ' locks', { moves }, idea.work + ' states visited'),
        );
      routes.push(route('First move', idea, idea.work + ' states visited'));
      return {
        routes,
        note: moves
          ? 'The proof replays real commands for every placement.'
          : 'An estimate only. Try increasing the budget.',
      };
    }
    if (step === 24) {
      for (const size of [3, 2]) {
        const spot = p.pocket.pocket(p.patterns.pack(view.grid), size);
        if (!spot) continue;
        const finish = roots.find(
          (m) => m.piece.type === 'T' && m.cleared === size && m.spin === 'full',
        );
        const info =
          'Centre ' +
          spot.x +
          ' · floor +' +
          spot.base +
          '\n' +
          spot.missing +
          ' missing · ' +
          (spot.ready ? 'roof' : 'open');
        routes.push(route((size === 3 ? 'Triple' : 'Double') + ' · ' + spot.quality, finish, info));
      }
      return {
        routes,
        note: 'Edit the board to disturb a pocket. A route plays only if the real search can spin now.',
      };
    }
    if (step === 25) {
      for (const size of [3, 2]) {
        const idea = p.chase.chase(view, roots, size, amount, 18);
        if (!idea) continue;
        const moves = reconstruct(idea, size);
        const label = size === 3 ? 'Triple' : 'Double';
        if (moves)
          routes.push(
            route(label + ' · full path', { moves }, idea.depth + ' placements before T'),
          );
        routes.push(route(label + ' · first move', idea, 'Plan again after the landing'));
      }
      return {
        routes,
        note: routes.length
          ? 'The build and the final kick are replayed by the original engine.'
          : 'No proof within the limit. Try more build turns.',
      };
    }
    view.incoming = amount;
    for (const specialist of ['master', 'perfect', 'speed', 'adaptive']) {
      const before = p.choose.choose(view, specialist);
      const after = p.expert.expert(view, specialist);
      for (const [label, move] of [
        ['Now', after],
        ['Before', before],
      ])
        if (move)
          routes.push({
            ...route(label + ' · ' + specialist, move, move.style + ' · ' + move.reason),
            face: specialist,
          });
    }
    return {
      routes,
      note: 'Compare the first move of the original and revised bots on this same board.',
    };
  }
  table({ scenes: scenes[step], range: ranges[step], face, plan });
}
