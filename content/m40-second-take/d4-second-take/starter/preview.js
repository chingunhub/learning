import { openDesk } from './workbench.js';
import * as tape from './src/tape.js';
import * as drive from './src/drive.js';
import * as player from './src/player.js';
import * as edit from './src/edit.js';

openDesk(4, { tape, drive, player, edit });
