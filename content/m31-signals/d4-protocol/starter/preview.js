// Run in a browser. Your server starts in court.js.
import { boot } from './signals.js';
import * as link from './src/link.js';
import * as echo from './src/echo.js';
import * as latency from './src/latency.js';
import * as protocol from './src/protocol.js';

boot(4, { link, echo, latency, protocol });
