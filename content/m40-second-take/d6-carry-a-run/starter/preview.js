import { openDesk } from './workbench.js';
import * as tape from './src/tape.js';
import * as drive from './src/drive.js';
import * as player from './src/player.js';
import * as edit from './src/edit.js';
import * as difference from './src/difference.js';
import * as archive from './src/archive.js';

openDesk(6, { tape, drive, player, edit, difference, archive });
