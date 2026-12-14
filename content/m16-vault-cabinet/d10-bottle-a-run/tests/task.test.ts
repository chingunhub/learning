import { expect } from 'expect';
import { encodeReplay, loadReplay } from '../src/codec.js';
import { parseRoom } from '../src/room.js';
import { createSession, recordBeat, sealLoop } from '../src/session.js';
const level = { id: 'test', rows: ['#a..@A.E#'], limit: 7, slots: 1 };
const base = { v: 1, level: 'test', tapes: [], track: '' };
const read = (over) => loadReplay(level, JSON.stringify({ ...base, ...over }));
test(
  'only the recipe travels in the exported JSON',
  () => {
    const session = recordBeat(createSession(parseRoom(level.rows), level), 'R');
    expect(JSON.parse(encodeReplay(level.id, session))).toEqual({ ...base, track: 'R' });
  },
  { hint: 'Export version, level ID, sealed tapes and live track. Positions are derived during playback.' },
);
test(
  'empty, partial and winning sessions round-trip with private state',
  () => {
    const fresh = createSession(parseRoom(level.rows), level);
    const sealed = sealLoop([...'LLL'].reduce(recordBeat, fresh));
    for (const s of [fresh, sealed, recordBeat(sealed, 'R'), [...'RRRRRR'].reduce(recordBeat, sealed)]) {
      const restored = loadReplay(level, encodeReplay(level.id, s));
      expect(restored).toEqual(s);
      expect(restored.world.actors).not.toBe(s.world.actors);
    }
  },
  { hint: 'Rebuild each tape in order, then record the live track without sealing it.' },
);
test(
  'reject bad text, format versions, room IDs and non-string fields',
  () => {
    for (const text of [null, '', '{', 'null', '[]']) expect(loadReplay(level, text)).toBeNull();
    for (const fields of [
      { v: 2 },
      { v: '1' },
      { level: 'elsewhere' },
      { tapes: 'R' },
      { track: 4 },
      { tapes: [2] },
    ])
      expect(read(fields)).toBeNull();
  },
  { hint: 'Parse defensively and check each field before trying to play any commands.' },
);
test(
  'enforce the alphabet, beat limit and slot count',
  () => {
    for (const fields of [
      { track: 'Q' },
      { track: 'u' },
      { tapes: ['L?'] },
      { tapes: [''] },
      { tapes: ['.', '.'] },
      { track: '........' },
      { tapes: ['........'] },
    ])
      expect(read(fields)).toBeNull();
  },
  { hint: 'A sealed tape must be nonempty. Every recording uses only U, R, D, L or a period.' },
);
test(
  'a won walk cannot have been sealed or followed by more input',
  () => {
    const small = { ...level, rows: ['@E'] };
    const decode = (fields) => loadReplay(small, JSON.stringify({ ...base, ...fields }));
    expect(decode({ tapes: ['R'] })).toBeNull();
    expect(decode({ track: 'R.' })).toBeNull();
    expect(decode({ track: 'R' }).world.won).toBe(true);
    const withTwoSlots = { ...level, slots: 2 };
    const impossibleSeal = JSON.stringify({ ...base, tapes: ['LLL', 'RRRRRR'] });
    expect(loadReplay(withTwoSlots, impossibleSeal)).toBeNull();
  },
  { hint: 'Validate the history against terminal game rules, even if the strings fit their budgets.' },
);
test(
  'reconstruct world state even when the text contains unrelated fields',
  () => {
    expect(read({ world: { won: true }, track: 'R' }).world).toEqual({
      actors: [4],
      crates: [],
      tick: 1,
      won: false,
    });
    expect(loadReplay({ ...level, rows: ['@@'] }, JSON.stringify(base))).toBeNull();
  },
  {
    hint: 'Derive positions, tick, and win status from level plus inputs. Check that its blueprint decodes.',
  },
);
