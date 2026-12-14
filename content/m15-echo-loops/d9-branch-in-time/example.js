import { parseRoom } from './src/room.js';
import { seek, branchAt } from './src/history.js';
import { createSession, recordBeat } from './src/session.js';

// Compare looking back one beat with rewriting history.
const room = parseRoom(['@..E']);
const start = createSession(room, { slots: 1, limit: 4 });
const moved = recordBeat(recordBeat(start, 'R'), 'R');
const preview = seek(moved, 1);
const branch = branchAt(moved, 1);
console.log(moved.track, preview?.tick, branch?.track);
