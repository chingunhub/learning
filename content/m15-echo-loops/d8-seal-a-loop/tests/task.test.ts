import { expect } from 'expect';
import { parseRoom } from '../src/room.js';
import { createSession, recordBeat, sealLoop } from '../src/session.js';
const room = parseRoom(['#a..@A.E#']);
const fresh = (limit = 7, slots = 1) => createSession(room, { limit, slots });
const enter = (s, keys) => [...keys].reduce(recordBeat, s);
test(
  'blocked moves and waits are both recorded, unknown controls cost nothing',
  () => {
    const s = fresh(),
      t = enter(s, 'R?.');
    expect(t.track).toBe('R.');
    expect(t.world.tick).toBe(2);
    expect(t.world.actors).toEqual([4]);
    expect(s.track).toBe('');
    expect(s.world.tick).toBe(0);
  },
  {
    hint: 'Validate the command alphabet first. A legal command consumes a beat even if the resulting move is blocked.',
  },
);
test(
  'sealing makes an echo, resets the floor, and preserves the previous session',
  () => {
    const r = parseRoom(['@$..E']),
      s = enter(createSession(r, { limit: 4, slots: 1 }), 'R');
    const sealed = sealLoop(s);
    expect(sealed.tapes).toEqual(['R']);
    expect(sealed.track).toBe('');
    expect(sealed.world).toEqual({ actors: [0, 0], crates: [1], tick: 0, won: false });
    expect(s.world.crates).toEqual([2]);
    expect(s.tapes).toEqual([]);
    const first = sealLoop(enter(fresh(4, 2), 'LL'));
    const second = sealLoop(enter(first, 'R.'));
    expect(first.tapes).toEqual(['LL']);
    expect(second.tapes).toEqual(['LL', 'R.']);
    expect(second.world.actors).toEqual([4, 4, 4]);
  },
  { hint: 'Create a fresh world from the blueprint after appending the nonempty recording.' },
);
test(
  'a full tape can be sealed, but cannot accept extra inputs',
  () => {
    const s = enter(fresh(2), 'LLR.');
    expect(s.track).toBe('LL');
    expect(s.world.tick).toBe(2);
    expect(sealLoop(s).tapes).toEqual(['LL']);
  },
  { hint: 'The beat budget applies to each live track. It does not prevent a rewind.' },
);
test(
  'empty, exhausted, and zero-slot rewinds do nothing',
  () => {
    expect(sealLoop(fresh()).tapes).toEqual([]);
    const full = enter(sealLoop(enter(fresh(), 'L')), 'R');
    expect(sealLoop(full)).toEqual(full);
    const zero = enter(fresh(4, 0), 'L');
    expect(sealLoop(zero)).toEqual(zero);
  },
  { hint: 'Check the number of sealed tapes separately from remaining beats.' },
);
test(
  'the live run can win with a recorded helper and then freezes',
  () => {
    const recorded = enter(fresh(), 'LLL'),
      won = enter(sealLoop(recorded), 'RRRRRR.');
    expect(won.world.won).toBe(true);
    expect(won.track).toBe('RRRRRR');
    expect(won.world.tick).toBe(6);
    expect(sealLoop(won)).toEqual(won);
  },
  { hint: 'Use commandsAt before appending this live input. A won room accepts no more beats or seals.' },
);
