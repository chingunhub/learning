// The preview supplies the display. Each rule comes from your project.
import { open } from './solo.js';
import * as goals from './src/goals.js';
import * as splits from './src/splits.js';
import * as garbage from './src/garbage.js';
import * as climb from './src/climb.js';

open(4, { goals, splits, garbage, climb });
