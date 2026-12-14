// Node entry for this drill. Connect only the features built so far.
import { venue } from './venue.js';
import { effects } from './effects.js';
import { spectators } from './spectators.js';

export function serve(host) {
  venue(host, [effects, spectators]);
}
