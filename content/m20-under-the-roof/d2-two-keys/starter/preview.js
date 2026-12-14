// A viewer for the decisions you build in src/.
import { openArena } from './arena.js';
import * as evidence from './src/evidence.js';
import * as arrivals from './src/arrivals.js';

openArena(2, { evidence, arrivals });
