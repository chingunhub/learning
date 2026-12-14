import { openDesk } from './workbench.js';
import * as tape from './src/tape.js';
import * as drive from './src/drive.js';
import * as player from './src/player.js';

openDesk(3, { tape, drive, player });
