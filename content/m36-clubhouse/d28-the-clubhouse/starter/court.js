// Node entry for this drill. Connect only the features built so far.
import { venue } from './venue.js';
import { effects } from './effects.js';
import { spectators } from './spectators.js';
import { leases } from './leases.js';
import { deadlines } from './deadlines.js';
import { recorder } from './recorder.js';
import { league } from './league.js';
import { ratings } from './ratings.js';
import { requests } from './requests.js';
import { matchmaking } from './matchmaking.js';
import { commons } from './commons.js';
import { refill } from './refill.js';
import { steward } from './steward.js';
import { emotes } from './emotes.js';
import { reliable } from './reliable.js';

export function serve(host) {
  venue(host, [
    effects,
    spectators,
    leases,
    deadlines,
    recorder,
    league,
    ratings,
    requests,
    matchmaking,
    commons,
    refill,
    steward,
    emotes,
    reliable,
  ]);
}
