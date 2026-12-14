// A viewer for the decisions you build in src/.
import { openArena } from './clearLab.js';
import * as evidence from './src/evidence.js';
import * as arrivals from './src/arrivals.js';
import * as offers from './src/offers.js';
import * as master from './src/master.js';
import * as setups from './src/setups.js';
import * as area from './src/area.js';
import * as finish from './src/finish.js';
import * as memo from './src/memo.js';
import * as book from './src/book.js';
import * as perfect from './src/perfect.js';

openArena(10, { evidence, arrivals, offers, master, setups, area, finish, memo, book, perfect });
