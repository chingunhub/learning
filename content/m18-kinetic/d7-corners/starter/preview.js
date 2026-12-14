// Read-only stage. Each drill adds one of your modules to the same game.
import { openStudio } from './studio.js';
import * as capture from './src/capture.js';
import * as resolve from './src/resolve.js';
import * as headroom from './src/headroom.js';
import * as impact from './src/impact.js';
import * as energy from './src/energy.js';
import * as shards from './src/shards.js';
import * as links from './src/links.js';

openStudio(7, { capture, resolve, headroom, impact, energy, shards, links });
