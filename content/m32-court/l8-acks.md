---
title: "Got it isn't played it"
minutes: 12
---

A player hits hard drop. The local piece locks. The reply comes back showing the next piece.

If the browser can't tell which commands are already included in that reply, it might replay hard drop on **the next piece as well**.

## Two numbers tell the story

Give each seat a mailbox with a small queue. The last sequence number we accepted is `last`. The last sequence number that reached the game is `ack`, short for acknowledgement.

| Event | last | ack | Waiting |
| --- | ---: | ---: | --- |
| Receive key 1 | 1 | 0 | 1 |
| Receive key 2 | 2 | 0 | 1, 2 |
| Tick consumes key 1 | 2 | 1 | 2 |
| Receive key 2 again | 2 | 1 | 2 |

WebSockets normally deliver text in order on an open connection. Duplicate commands can still come from an application's retry logic. Give the command an identity before it leaves the browser.

```viz ackWire
{}
```

### Which list would you draw?

The latest picture shows a slide to the left. We still want to see a drop. Find the field that makes the drop disappear too early.

```js trace
const unconfirmed = [
  { seq: 1, key: "left" },
  { seq: 2, key: "drop" }
];
const latest = { last: 2, ack: 1 };
const replay = unconfirmed.filter(c => c.seq > latest.last);
console.log(replay);
```

Change the comparison to use the number of the last **played** key. What if the picture now has `ack: 2`?

## Two queues meet

Our earlier `humanTurn` in `modes/inputPhase.js` already handles a tricky case. A key arrives in the same tick as an automatic lock. The game saves that key in `seat.commandQueue` and plays it next tick.

If we pop the mailbox too early, we tell the browser a move already happened. If we supply the key again next tick, the engine gets a duplicate.

So the clock peeks at the front before each update. If the game already holds a command, give it no new one. After the update, take the front command out of the mailbox only if the game has consumed it.

```quiz
Q: Sequence 6 is in both the mailbox and the game's own buffer after an automatic lock. What do you supply on the next tick?
- [ ] Key 6 again
- [ ] Key 7
- [x] No new key
> The game already has key 6. Wait until its buffer empties before acknowledging that key and offering the next one.
```

We limit the queue to twelve keys per seat. Past that limit, we refuse new commands. The browser will need a way to recover from a refused send without jumping over a number. That's coming when we wire the two halves together.
