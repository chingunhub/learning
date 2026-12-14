import { expect } from 'expect';
import * as subject from '../src/blueprint.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { seededGame, readTurn, playInputs } from '../cpu/turn.js';
const read = (g) => ({ ...readTurn(g), next: g.queue.slice(0, 6) });

test(
  'An early I produces a real opening spin double',
  () => {
    const game = seededGame(2);
    const start = read(game);
    const old = JSON.stringify(start);
    const result = subject.blueprint(start);
    expect(result?.reason).toBe('blueprint');
    expect(result.moves.filter((m) => m === 'drop')).toHaveLength(1);
    expect(result.route.slice(0, result.moves.length)).toEqual(result.moves);
    let commands = [];
    for (const m of result.route) {
      commands.push(m);
      if (m === 'drop') {
        expect(playInputs(game, commands)).toBe(true);
        commands = [];
      }
    }
    expect(commands).toEqual([]);
    expect(game.lines).toBe(2);
    expect(game.spins).toBe(1);
    expect(JSON.stringify(start)).toBe(old);
  },
  {
    hint: 'Follow the full sequence, including the pocket and the final rotation. The public moves list covers just the first piece.',
  },
);

test(
  'A T held at the end of the visible queue needs a swap',
  () => {
    const result = subject.blueprint(read(seededGame(5)));
    expect(result?.finish[0]).toBe('hold');
    expect(result.route.slice(-result.finish.length)).toEqual(result.finish);
  },
  {
    hint: 'If none of the targets use T, a visible T remaining at the end of the forecast is in the pocket.',
  },
);

test(
  'A blocked or unavailable finish must not be advertised',
  () => {
    const start = read(seededGame(2));
    let asked = 0;
    const choice = subject.blueprint(start, undefined, (grid, piece) => {
      expect(piece.type).toBe('T');
      asked++;
      return [];
    });
    expect(asked).toBeGreaterThan(0);
    expect(choice).toBeNull();
    expect(subject.blueprint(view([], 'I', 'ZSLJO', null, true))).toBeNull();
    expect(subject.blueprint(start, [])).toBeNull();
  },
  {
    hint: 'After the opening is built, call the supplied search for the T. An empty result rules out this roof.',
  },
);

test(
  'Reject a picture that offers only an ordinary open drop',
  () => {
    const rows = ['..........', '..........', 'OO........', 'OO........'];
    const start = view([], 'O', 'TI');
    expect(subject.blueprint(start, [{ name: 'Fake', rows }])).toBeNull();
  },
  { hint: 'Look at the actual spin kind and row count. A reachable shape alone is not enough.' },
);
