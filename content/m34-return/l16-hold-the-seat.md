---
title: "A dropped link is a missing keyup"
minutes: 12
---

Try holding Right. Pull the network cable before you lift your finger. What message will the server never receive?

The server is the only place we can guarantee a **release** will happen. It has to invent one on disconnect.

## Follow three traces

1. The game remembers that a direction is down. `letGo(game)` already handles this in local duels.
2. The engine may be carrying a command into the next piece because gravity locked the current one first. Look at `seat.commandQueue`.
3. The network mailbox could hold another dozen keys. Including an old drop. Do you want that to land when you finally return?

```viz keyLost
{}
```

Watch where the piece goes with each protection switched off. The experiment uses a slower repeat so you can follow it. Even after we release all three, gravity still moves the piece. **The clock is shared.**

## Decide what came before the break

Our policy discards everything **unplayed** from the old connection. Keep `ack`, empty the mailbox and set `last` back to `ack`. The new socket starts a fresh outgoing queue there. Reusing a number works because we have closed the old connection and abandoned its unplayed suffix.

```js
// Before the cut
//   played 41 · received 43 · keys 42, 43 still waiting
// After the cut
//   played 41 · received 41 · next legal key 42
```

This is a boundary between connections. During a normal connection we still insist that both numbers only go up.

Here's the first message after a return. We remembered to throw away the old keys. Why is the replacement key still getting turned down?

```js trace
const box = { ack: 41, last: 43, keys: [42, 43] };
box.keys.length = 0;
const firstAfterReturn = box.ack + 1;
console.log("Accept next?", firstAfterReturn === box.last + 1);
```

Restore the server's idea of the next number without telling it a drop was played.

## Winning by staying

The player can still top out in the eight seconds we give them. That natural outcome wins. Otherwise, when the deadline arrives, decide the result using the whole batch of expired IDs. If both seats expire in the same sweep there's no survivor.

A deliberate **Concede** uses the same result function with one ID. Both paths report the outcome through the same finish callback, so later we can count a single game in the league.

```quiz
Q: Why check for an existing outcome before awarding a forfeit?
- [ ] To allow the losing player to replay the match
- [x] The game may have ended naturally while the socket was missing
- [ ] The next socket could still have a new key
> Once a result is final, a later timeout must not replace it or pay the players again.
```

Start a live duel in Play. Choose **Network → Cut link**. In the other window watch the falling piece and the return countdown. Try a quick return, a timeout and a deliberate concession.
