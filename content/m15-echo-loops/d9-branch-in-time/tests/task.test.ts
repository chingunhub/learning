import { expect } from 'expect';
import { branchAt, seek, undo } from '../src/history.js';
import { parseRoom } from '../src/room.js';
import { createSession, recordBeat, sealLoop } from '../src/session.js';
const room = parseRoom(['#a..@A.E#']);
const enter = (s, keys) => [...keys].reduce(recordBeat, s);
const blank = () => createSession(room, { limit: 10, slots: 2 });
const helper = () => sealLoop(enter(blank(), 'LLL'));
test(
  'scrubbing restores the exact beat and clamps both ends',
  () => {
    const s = enter(helper(), 'RRRRR');
    expect(seek(s, -3).actors).toEqual([4, 4]);
    expect(seek(s, 2)).toEqual({ actors: [2, 4], crates: [], tick: 2, won: false });
    expect(seek(s, 99)).toEqual(s.world);
    expect(s.track).toBe('RRRRR');
  },
  { hint: 'Replay all sealed tapes with only the first clamped number of live inputs.' },
);
test(
  'branching drops only the live suffix and the original can still be replayed',
  () => {
    const s = enter(helper(), 'RRRRR');
    const branch = enter(branchAt(s, 3), 'L');
    expect(branch.track).toBe('RRRL');
    expect(branch.world.actors).toEqual([1, 3]);
    expect(branch.tapes).toEqual(['LLL']);
    expect(s.world.actors).toEqual([1, 6]);
  },
  { hint: 'Return a new session with the prefix and its reconstructed world. Keep the sealed recordings.' },
);
test(
  'undoing a winning beat makes a room playable again',
  () => {
    const won = enter(helper(), 'RRRRRR'),
      earlier = undo(won);
    expect(earlier.track).toBe('RRRRR');
    expect(earlier.world.won).toBe(false);
    expect(recordBeat(earlier, 'R').world).toEqual(won.world);
  },
  { hint: 'Rebuild the won flag together with the positions. A position-only undo leaves a frozen game.' },
);
test(
  'undo across a rewind reopens only the newest tape',
  () => {
    const first = helper(),
      second = enter(first, '..R');
    const reopened = undo(sealLoop(second));
    expect(reopened).toEqual(second);
    expect(reopened.tapes).toEqual(['LLL']);
    expect(undo(blank())).toEqual(blank());
  },
  {
    hint: 'On an empty live track, remove the last tape, make it live, and replay with the remaining echoes.',
  },
);
test(
  'branching at zero restores boxes as well as actors',
  () => {
    const r = parseRoom(['@$..E']),
      moved = enter(createSession(r, { limit: 5, slots: 0 }), 'RR');
    expect(branchAt(moved, 0).world.crates).toEqual([1]);
    expect(moved.world.crates).toEqual([3]);
  },
  { hint: 'Crates are part of a world. Replaying the empty prefix starts from the original room.' },
);
