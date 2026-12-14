import { loadReplay } from './codec.js';
import { soloDistance } from './design.js';
import { parseRoom } from './room.js';
import { VAULTS } from './vaults.js';

// The workshop has a fixed display and a bounded solo search.
export function inspectPuzzle(level, witness) {
  const fail = (reason) => ({ ok: false, reason });
  if (level?.id !== 'workshop' || typeof level.name !== 'string' || !level.name.trim())
    return fail('Give your workshop room a name and keep its ID as workshop.');
  if (typeof level.cue !== 'string' || !level.cue.trim())
    return fail('Give the player a short clue in the cue field.');
  if (!Number.isInteger(level.limit) || level.limit < 1 || level.limit > 12 || ![1, 2].includes(level.slots))
    return fail('Choose a budget of 1–12 beats and one or two echo slots.');
  const room = parseRoom(level.rows);
  if (!room || room.width > 12 || room.height > 8 || room.crates.length > 1)
    return fail('Use a valid blueprint up to 12 × 8 with at most one crate.');
  if (!['a', 'b'].some((c) => room.tiles.includes(c) && room.tiles.includes(c.toUpperCase())))
    return fail('Include a plate and a door on the same channel.');
  if (VAULTS.some((v) => v.rows.join('\n') === level.rows.join('\n')))
    return fail('Draw a room of your own for the last campaign slot.');
  const solo = soloDistance(room, level.limit);
  if (solo !== null) return fail('Solo escape in ' + solo + ' beats. Find the shortcut on the map.');
  const text = JSON.stringify({ v: 1, level: level.id, tapes: witness?.tapes, track: witness?.track });
  const run = loadReplay(level, text);
  if (!run?.world.won || run.tapes.length === 0)
    return fail('Supply a legal winning recording that uses an echo.');
  return { ok: true, reason: 'Echo escape verified within ' + level.limit + ' beats.' };
}
