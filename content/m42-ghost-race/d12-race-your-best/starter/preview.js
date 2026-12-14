import { openDesk } from './workbench.js';
import * as tape from './src/tape.js';
import * as drive from './src/drive.js';
import * as player from './src/player.js';
import * as edit from './src/edit.js';
import * as difference from './src/difference.js';
import * as archive from './src/archive.js';
import * as brush from './src/brush.js';
import * as code from './src/code.js';
import * as judge from './src/judge.js';
import * as routes from './src/routes.js';
import * as solve from './src/solve.js';
import planner from '@blockfall/planner';
import * as race from './src/race.js';

openDesk(12, {
  tape,
  drive,
  player,
  edit,
  difference,
  archive,
  brush,
  code,
  judge,
  routes,
  solve,
  planner,
  race,
});
