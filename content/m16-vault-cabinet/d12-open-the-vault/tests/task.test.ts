import { expect } from 'expect';
import { act, createCampaign, visit } from '../src/campaign.js';
import { loadReplay } from '../src/codec.js';
import { VAULTS } from '../src/vaults.js';
import { workshop, witness } from '../src/workshop.js';
const rooms = ['one', 'two', 'three'].map((id) => ({ id, name: id, rows: ['@..E'], limit: 8, slots: 1 }));
const enter = (g, track) => [...track].reduce(act, g);
test(
  'start in room zero and open only a room whose predecessors are cleared',
  () => {
    const first = createCampaign(rooms);
    expect(first.index).toBe(0);
    expect(visit(first, 1)).toEqual(first);
    const win = enter(first, 'RRR'),
      second = visit(win, 1);
    expect(second.index).toBe(1);
    expect(second.session.world.tick).toBe(0);
    for (const i of [-1, 1.5, 2, 3]) expect(visit(second, i)).toEqual(second);
    expect(visit(second, 0).index).toBe(0);
    expect(first.best).toEqual({});
  },
  {
    hint: 'Check bounds and every earlier room. Enter a fresh world while carrying the best recordings forward.',
  },
);
test(
  'rank wins first by echoes, then by all recorded beats, and keep earlier ties',
  () => {
    let g = act(enter(createCampaign(rooms), '.'), 'rewind');
    g = enter(g, 'RRR');
    expect(g.best.one.echoes).toBe(1);
    expect(g.best.one.beats).toBe(4);
    g = enter(act(g, 'restart'), '...RRR');
    expect(g.best.one.echoes).toBe(0);
    expect(g.best.one.beats).toBe(6);
    g = enter(act(g, 'restart'), '.RRR');
    const kept = g.best.one.text;
    expect(g.best.one.beats).toBe(4);
    g = enter(act(g, 'restart'), 'R.RR');
    expect(g.best.one.text).toBe(kept);
    expect(loadReplay(rooms[0], kept).world.won).toBe(true);
  },
  {
    hint: 'Sum the lengths of all sealed tapes plus the live one. Replace a best only on a strict improvement.',
  },
);
test(
  'undo, restart, and revisit preserve earned results',
  () => {
    const win = enter(createCampaign(rooms), 'RRR');
    const undone = act(win, 'undo');
    expect(undone.session.world.won).toBe(false);
    expect(undone.best).toEqual(win.best);
    expect(act(undone, 'restart').session.track).toBe('');
    expect(visit(undone, 1).session.tapes).toEqual([]);
  },
  {
    hint: 'Campaign bests outlive the current session. Use the history and session functions for room controls.',
  },
);
test(
  'reload only winning recordings for their intended rooms',
  () => {
    const won = enter(createCampaign(rooms), 'RRR');
    const g = createCampaign(rooms, { one: won.best.one.text, two: 'broken', three: won.best.one.text });
    expect(g.best).toEqual(won.best);
    expect(visit(g, 1).index).toBe(1);
    const unfinished = JSON.stringify({ v: 1, level: 'one', tapes: [], track: 'R' });
    expect(createCampaign(rooms, { one: unfinished }).best).toEqual({});
    const isolated = createCampaign(rooms, {
      two: JSON.stringify({ v: 1, level: 'two', tapes: [], track: 'RRR' }),
    });
    expect(isolated.best.two?.beats).toBe(3);
    expect(visit(isolated, 2)).toEqual(isolated);
  },
  {
    hint: 'Read each saved text with loadReplay under its own level, and derive its score only if that world won.',
  },
);
test(
  'all five campaign rooms and your workshop can be cleared through the gameplay controls',
  () => {
    const levels = [...VAULTS, workshop],
      routes = [
        { tapes: [], track: 'RRDRRRR' },
        { tapes: ['LLL'], track: 'RRRRRR' },
        { tapes: ['U.RRRR'], track: 'DRRRRRRRRR' },
        { tapes: ['RRR'], track: 'LLLRRRDDD' },
        { tapes: ['LLLL', 'RRRR'], track: '....DDD' },
        witness,
      ];
    let game = createCampaign(levels);
    routes.forEach((route, i) => {
      game = visit(game, i);
      expect(game.index).toBe(i);
      for (const tape of route.tapes) game = act(enter(game, tape), 'rewind');
      game = enter(game, route.track);
      expect(game.session.world.won).toBe(true);
      expect(loadReplay(levels[i], game.best[levels[i].id].text).world.won).toBe(true);
    });
  },
  {
    hint: 'Use the same input and rewind rules as the individual drills. Winning the final live walk earns each unlock.',
  },
);
