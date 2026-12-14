// Read-only stage. Each drill adds one of your modules to the same game.
import { openStudio } from './studio.js';
import * as capture from './src/capture.js';
import * as resolve from './src/resolve.js';
import * as headroom from './src/headroom.js';

openStudio(3, { capture, resolve, headroom });
