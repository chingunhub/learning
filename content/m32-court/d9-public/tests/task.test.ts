import { expect } from 'expect';
import * as subject from '../src/snapshot.js';
const player = (id, code = '') => ({ id, name: 'Player_' + id, code });
const pair = () => [player('a'), player('b')];
import { table } from '../src/lobby.js';
const match = (rule = 'Duel') => ({ ...table(pair(), 1), rule, phase: 'live' });
import { round } from '../src/round.js';
import { COLORS } from '../engine/config.js';
import { GARBAGE } from '../rivals/counter.js';
import { receive } from '../modes/settle.js';
const example = () => round(match('Crossfire'), 5).match.seats[0];

test(
  'Every colour round-trips, including air and garbage',
  () => {
    const row = [null, ...[...'IJLOSTZ'].map((k) => COLORS[k]), GARBAGE, null];
    const grid = [row, row];
    expect(subject.pack(grid)).toEqual(['.IJLOSTZ#.', '.IJLOSTZ#.']);
    const out = subject.unpack(['.IJLOSTZ#.', '.IJLOSTZ#.']);
    expect(out).toEqual(grid);
    expect(out[0]).not.toBe(out[1]);
  },
  { hint: 'Return an array of strings from pack. Unpack each row into a fresh array.' },
);

test(
  'Pose ignores any extra fields',
  () => {
    const expected = example().game.piece;
    expect(
      subject.pose({ type: 'I', col: 3, row: 0, rotation: 1, color: 'oops', shape: [] }),
    ).toEqual(expected);
    expect(subject.pose({ type: 'T', rotation: 3, row: 14, col: 2 })).toMatchObject({
      shape: [
        [0, 1, 0],
        [1, 1, 0],
        [0, 1, 0],
      ],
      row: 14,
      col: 2,
    });
    expect(subject.pose(null)).toBeNull();
  },
  { hint: 'Start from a fresh shape. Only copy the three numeric pose fields.' },
);

test(
  'The public picture contains no private bag, gap or intent',
  () => {
    const s = example(),
      g = s.game;
    g.queue.push('I', 'T', 'O', 'J', 'S', 'Z', 'L');
    receive(s, 'private', 3, 100);
    const p = subject.picture(s);
    expect(p).toEqual({
      grid: subject.pack(g.grid),
      piece: { type: 'I', row: 0, col: 3, rotation: 1 },
      hold: g.hold,
      canHold: g.canHold,
      next: g.queue.slice(0, 6),
      over: g.over,
      score: g.score,
      lines: g.lines,
      combo: g.combo,
      chain: g.backToBack,
      placed: s.placed,
      pending: [{ lines: 3, at: 850 }],
      stats: s.stats,
      zone: { ...s.zone, bank: [] },
    });
    expect(JSON.parse(JSON.stringify(p))).toEqual(p);
  },
  {
    hint: 'Build the object from allowed fields. Pending attacks keep only lines and arrival time.',
  },
);

test(
  'Later ticks leave the snapshot unchanged',
  () => {
    const s = example();
    s.zone.bank = [Array(10).fill(COLORS.I)];
    s.zone.power = 7;
    receive(s, 'private', 2, 80);
    const data = subject.picture(s),
      old = structuredClone(data);
    s.stats.sent++;
    s.pending[0].lines--;
    s.game.queue.shift();
    s.zone.bank[0][1] = COLORS.J;
    s.game.piece.row++;
    expect(data.zone.bank).toEqual(['IIIIIIIIII']);
    expect(data).toEqual(old);
    s.game.piece = null;
    expect(subject.picture(s).piece).toBeNull();
  },
  {
    hint: 'Pack the bank separately from the main grid. Copy each nested structure the game can still change.',
  },
);
