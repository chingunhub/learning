// The preview supplies the display. Each rule comes from your project.
import { open } from './exchange.js';
import * as goals from './src/goals.js';
import * as splits from './src/splits.js';
import * as garbage from './src/garbage.js';
import * as climb from './src/climb.js';
import * as power from './src/power.js';
import * as packets from './src/packets.js';

open(6, { goals, splits, garbage, climb, power, packets });
