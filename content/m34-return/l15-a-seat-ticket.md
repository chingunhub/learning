---
title: "Come back to the same seat"
minutes: 12
---

Perfect is ready to play. The connection drops. Half a second later a new socket arrives and says “I'm Perfect.”

Names are public. A socket is temporary. Neither fact is enough to decide who should have the old seat.

## Hand over a small secret

Give a newly seated player a random **ticket**. Only that player's socket gets it. The server saves `{ ticket, until: null }` under the player's existing game ID.

Let's isolate the clock check and omit the secret. The player leaves at 500 ms. At which two readings could a matching ticket work?

```js trace
const entry = { until: null };
for (const now of [300, 500, 8499, 8500]) {
  if (now === 500) entry.until = now + 8000;
  const away = entry.until !== null;
  console.log(now, away && now < entry.until);
}
```

Make the last comparison inclusive. How did the instant of expiry change?

`until: null` means the owner is **connected**. No one can use the ticket yet. On a lost connection, set an absolute deadline, for example `now + 8000`. Now we can accept a claim, but only before that instant.

```viz seatTicket
{}
```

With two windows asking for the same ticket, which one should get the seat? If the claim succeeds, delete the record **inside the same synchronous function** that checked it. The second request should find nothing. The server will immediately issue the winner a fresh ticket for next time.

## Storage has a lifetime

The server uses [`crypto.randomUUID()`](https://nodejs.org/api/webcrypto.html#cryptorandomuuid) to generate these example tickets. Pass a different `make` function in a test and you can predict exactly what will be issued.

The preview keeps its copy in [sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage) so that a reload in this tab has a chance to recover. An in-memory copy still works if the browser blocks storage. The ticket never belongs in the directory, replay, URL, console or chat.

This is a short-lived seat in a **trusted local exercise**. Scripts running in the same origin can access browser storage. Keep real passwords and production session credentials out of your project.

## Clear out old records

A late claim should fail even if the next cleanup has yet to run. Keep expired rows until `expire(now)` collects them. That way the server knows which players need to be taken out of the room.

```quiz
Q: A ticket expires at 8,000. A claim arrives at exactly 8,000, before cleanup. What happens?
- [ ] The claim wins because its record is still present
- [x] It fails. The next cleanup can still find the player
- [ ] The server grants a fresh eight seconds
> A deadline is exclusive. A cleanup timer can arrive late without making the ticket last longer.
```

In Play, start **two windows** and get as far as Ready. Disconnect one player **in the lobby**. Try returning immediately, then again after eight seconds. Next we'll extend the same courtesy to a player in the middle of a drop.
