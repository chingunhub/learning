// Read-only stage. Each drill adds one of your modules to the same game.
import { openStudio } from './studio.js';
import * as capture from './src/capture.js';
import * as resolve from './src/resolve.js';

openStudio(2, { capture, resolve });
