import { openDesk } from './workbench.js';
import * as tape from './src/tape.js';
import * as drive from './src/drive.js';

openDesk(2, { tape, drive });
