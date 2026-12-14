// A viewer for the decisions you build in src/.
import { openArena } from './clearLab.js';
import * as evidence from './src/evidence.js';
import * as arrivals from './src/arrivals.js';
import * as offers from './src/offers.js';
import * as master from './src/master.js';
import * as setups from './src/setups.js';
import * as area from './src/area.js';

openArena(6, { evidence, arrivals, offers, master, setups, area });
