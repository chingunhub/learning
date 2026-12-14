// Read-only stage. Each drill adds one of your modules to the same game.
import { openStudio } from './studio.js';
import * as capture from './src/capture.js';
import * as resolve from './src/resolve.js';
import * as headroom from './src/headroom.js';
import * as impact from './src/impact.js';
import * as energy from './src/energy.js';

openStudio(5, { capture, resolve, headroom, impact, energy });
