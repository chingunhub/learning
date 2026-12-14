// Read-only stage. Each drill adds one of your modules to the same game.
import * as film from './film.js';
import { openStudio } from './studio.js';
import * as capture from './src/capture.js';
import * as resolve from './src/resolve.js';
import * as headroom from './src/headroom.js';
import * as impact from './src/impact.js';
import * as energy from './src/energy.js';
import * as shards from './src/shards.js';
import * as links from './src/links.js';
import * as bubble from './src/bubble.js';
import * as light from './src/light.js';
import * as sky from './src/sky.js';
import * as motif from './src/motif.js';
import * as synth from './src/synth.js';
import * as mood from './src/mood.js';
import * as director from './src/director.js';

import { ocean } from './src/ocean.js';

openStudio(20, {
  ocean,
  film,
  capture,
  resolve,
  headroom,
  impact,
  energy,
  shards,
  links,
  bubble,
  light,
  sky,
  motif,
  synth,
  mood,
  director,
});
