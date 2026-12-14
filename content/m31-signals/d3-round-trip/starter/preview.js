// Run in a browser. Your server starts in court.js.
import { boot } from './signals.js';
import * as link from './src/link.js';
import * as echo from './src/echo.js';
import * as latency from './src/latency.js';

boot(3, { link, echo, latency });
