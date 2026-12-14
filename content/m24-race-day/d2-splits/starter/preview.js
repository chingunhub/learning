// The preview supplies the display. Each rule comes from your project.
import { open } from './solo.js';
import * as goals from './src/goals.js';
import * as splits from './src/splits.js';

open(2, { goals, splits });
