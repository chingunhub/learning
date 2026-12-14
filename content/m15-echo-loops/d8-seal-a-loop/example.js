import { parseRoom } from './src/room.js';
import { createSession, recordBeat, sealLoop } from './src/session.js';

// Watch what resets and what survives a rewind.
const room = parseRoom(['a@AE']);
const start = createSession(room, { slots: 1, limit: 4 });
if (start) {
  const left = recordBeat(start, 'L');
  if (left) console.log(sealLoop(left));
}
