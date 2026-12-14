// A viewer for the decisions you build in src/.
import { openArena } from './rematch.js';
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
import * as lanes from './src/lanes.js';
import * as wide from './src/wide.js';
import * as speed from './src/speed.js';
import * as counter from './src/counter.js';
import * as blueprint from './src/blueprint.js';
import * as adaptive from './src/adaptive.js';
import * as budget from './src/budget.js';
import * as choose from './src/choose.js';
import * as contest from './src/contest.js';
import * as patterns from './src/patterns.js';
import * as future from './src/future.js';
import * as packing from './src/packing.js';
import * as box from './src/box.js';
import * as pocket from './src/pocket.js';
import * as chase from './src/chase.js';
import * as expert from './src/expert.js';
import * as evidenceRun from './src/evidenceRun.js';

openArena(27, {
  evidence,
  arrivals,
  offers,
  master,
  setups,
  area,
  finish,
  memo,
  book,
  perfect,
  lanes,
  wide,
  speed,
  counter,
  blueprint,
  adaptive,
  budget,
  choose,
  contest,
  patterns,
  future,
  packing,
  box,
  pocket,
  chase,
  expert,
  evidenceRun,
});
