// A viewer for the decisions you build in src/.
import { openArena } from './arena.js';
import * as evidence from './src/evidence.js';
import * as arrivals from './src/arrivals.js';
import * as offers from './src/offers.js';
import * as master from './src/master.js';
import * as setups from './src/setups.js';

openArena(5, { evidence, arrivals, offers, master, setups });
