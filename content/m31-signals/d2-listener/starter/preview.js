// Run in a browser. Your server starts in court.js.
import { boot } from './signals.js';
import * as link from './src/link.js';
import * as echo from './src/echo.js';

boot(2, { link, echo });
