// Run in a browser. Your server starts in court.js.
import { boot } from './live.js';
import { returnTrip } from './returnTrip.js';
import { replayDesk } from './replayDesk.js';
import { signingDesk } from './signingDesk.js';
import { profiles } from './profiles.js';
import { invites } from './invites.js';
import { talk } from './talk.js';
import { safetyDesk } from './safetyDesk.js';
import { picker } from './picker.js';
import { delivery } from './delivery.js';
import * as link from './src/link.js';
import * as echo from './src/echo.js';
import * as latency from './src/latency.js';
import * as protocol from './src/protocol.js';
import * as queue from './src/queue.js';
import * as lobby from './src/lobby.js';
import * as round from './src/round.js';
import * as inbox from './src/inbox.js';
import * as snapshot from './src/snapshot.js';
import * as director from './src/director.js';
import * as uplink from './src/uplink.js';
import * as predict from './src/predict.js';
import * as feedback from './src/feedback.js';
import * as observe from './src/observe.js';
import * as ticket from './src/ticket.js';
import * as grace from './src/grace.js';
import * as retry from './src/retry.js';
import * as record from './src/record.js';
import * as identity from './src/identity.js';
import * as proof from './src/proof.js';
import * as rating from './src/rating.js';
import * as challenge from './src/challenge.js';
import * as ladder from './src/ladder.js';
import * as text from './src/text.js';
import * as bucket from './src/bucket.js';
import * as safety from './src/safety.js';
import * as stickers from './src/stickers.js';
import * as club from './src/club.js';

boot(
  28,
  {
    link,
    echo,
    latency,
    protocol,
    queue,
    lobby,
    round,
    inbox,
    snapshot,
    director,
    uplink,
    predict,
    feedback,
    observe,
    ticket,
    grace,
    retry,
    record,
    identity,
    proof,
    rating,
    challenge,
    ladder,
    text,
    bucket,
    safety,
    stickers,
    club,
  },
  [returnTrip, replayDesk, signingDesk, profiles, invites, talk, safetyDesk, picker, delivery],
);
